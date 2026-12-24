import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger, Span } from "@ovr/observability/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { OverlayArgumentsSchema } from "@ovr/contracts/overlay/schema";
import type { OverlayOutput } from "@ovr/contracts/overlay/schema";
import { findPoints } from "@ovr/live/point/point";
import type { PointFetcher } from "@ovr/contracts/point/schema";

import { addDrawings } from "@ovr/drawing/overlay/add";
import { buildDrawingBatch } from "@ovr/drawing/overlay/batch";
import { sharedMarkClaims } from "@ovr/drawing/overlay/claims";
import { describeOverlayFailure, OverlayFailureSchema } from "@ovr/drawing/overlay/failure";
import { locateTargets } from "@ovr/drawing/overlay/locate";
import { describeDroppedFigures, reportMissing } from "@ovr/drawing/overlay/report";
import type { OverlayCall } from "@ovr/drawing/overlay/contract";
import type {
  LocatedTargets,
  OverlayPointLookup,
  OverlayToolDependencies,
} from "@ovr/drawing/overlay/schema";
import { collectOutlineTargets, collectTargets } from "@ovr/drawing/overlay/targets";

const STILL_LOOKING_ADVICE =
  "Still looking for these. Say you are looking. Do not say anything is marked yet; the mark appears by itself.";

const MILLISECONDS_PER_SECOND = 1000;

export function createOverlayPointLookup(fetch: PointFetcher, logger?: Logger): OverlayPointLookup {
  return (request) => {
    if (logger === undefined) {
      return findPoints({ ...request, fetch });
    }

    return findPoints({ ...request, fetch, logger });
  };
}

export async function answerOverlayToolCall(
  toolCall: LiveToolCall,
  dependencies: OverlayToolDependencies,
): Promise<LiveToolOutput> {
  const logger = (dependencies.logger ?? NOOP_LOGGER).withScope("overlay");

  try {
    return await handleOverlayToolCall(toolCall, dependencies);
  } catch (error) {
    const failure = OverlayFailureSchema.safeParse(error);
    const output = describeOverlayFailure(failure.success ? failure.data : null);

    logger.warn("overlay.failed", { callId: toolCall.callId, name: toolCall.name });
    logger.diagnostic("overlay.failure", { callId: toolCall.callId, output });

    return output;
  }
}

export async function handleOverlayToolCall(
  toolCall: LiveToolCall,
  dependencies: OverlayToolDependencies,
): Promise<OverlayOutput> {
  const logger = (dependencies.logger ?? NOOP_LOGGER).withScope("overlay");
  const span = logger.span("overlay.tool", {
    callId: toolCall.callId,
    name: toolCall.name,
  });

  try {
    logger.diagnostic("overlay.arguments", {
      callId: toolCall.callId,
      arguments: toolCall.arguments,
    });

    const call = prepareCall(toolCall, dependencies, logger, span);
    const output = await answerInTime(call);

    logger.diagnostic("overlay.result", { callId: toolCall.callId, output });
    span.end({ drawnCount: output.drawn.length, missingCount: output.missing.length });

    return output;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Could not draw the camera mark"));
    throw error;
  }
}

function prepareCall(
  toolCall: LiveToolCall,
  dependencies: OverlayToolDependencies,
  logger: Logger,
  span: Span,
): OverlayCall {
  const overlayArguments = OverlayArgumentsSchema.parse(toolCall.arguments);
  const targets = collectTargets(overlayArguments.items);
  const claims = dependencies.claims ?? sharedMarkClaims;
  const startedAt = performance.now();

  logger.info("overlay.targets", { callId: toolCall.callId, targetCount: targets.length });

  return {
    callId: toolCall.callId,
    items: overlayArguments.items,
    figures: overlayArguments["shapes"]?.figures ?? [],
    droppedFigureCount: overlayArguments["shapes"]?.droppedCount ?? 0,
    shouldKeep: overlayArguments.keep === true,
    targets,
    lookup: { targets, outlineTargets: collectOutlineTargets(overlayArguments.items) },
    claims,
    sequence: claims.begin(),
    dependencies,
    logger,
    span,
    describeMarked: (isLate) => ({
      callId: toolCall.callId,
      isLate,
      secondsSinceCall: (performance.now() - startedAt) / MILLISECONDS_PER_SECOND,
    }),
  };
}

async function answerInTime(call: OverlayCall): Promise<OverlayOutput> {
  const locating = locateTargets(call.lookup, call.dependencies, call.span);
  const waitInMilliseconds = call.dependencies.answerWithinInMilliseconds;

  if (waitInMilliseconds === undefined || call.targets.length === 0) {
    return answerWithMarks(call, await locating);
  }

  const wait = call.dependencies.wait ?? sleep;
  const located = await Promise.race([locating, wait(waitInMilliseconds).then(() => null)]);

  return located === null ? answerStillLooking(call, locating) : answerWithMarks(call, located);
}

function answerWithMarks(call: OverlayCall, { points, reference }: LocatedTargets): OverlayOutput {
  const batch = buildDrawingBatch(call.callId, call.items, points, call.figures);
  const addition = { drawings: batch.drawings, reference, shouldKeep: call.shouldKeep };

  addDrawings(addition, call.dependencies.drawingStore, call.span);
  call.claims.record(
    call.sequence,
    batch.drawings.map((drawing) => drawing.target),
  );

  if (batch.drawings.length > 0) {
    call.logger.info("overlay.marked", call.describeMarked(false));
  }

  return describeFigures(call, {
    drawn: batch.drawings.map((drawing) => drawing.id),
    missing: batch.missing,
    ...reportMissing(batch),
  });
}

function answerStillLooking(call: OverlayCall, locating: Promise<LocatedTargets>): OverlayOutput {
  const batch = buildDrawingBatch(call.callId, [], new Map(), call.figures);
  const addition = { drawings: batch.drawings, reference: null, shouldKeep: call.shouldKeep };

  addDrawings(addition, call.dependencies.drawingStore, call.span);
  const clearCount = call.dependencies.solidStore?.readClearCount();

  void import("@ovr/drawing/overlay/late").then(({ finishLate }) =>
    finishLate(call, locating, clearCount),
  );

  return describeFigures(call, {
    drawn: batch.drawings.map((drawing) => drawing.id),
    missing: [],
    stillLooking: [...call.targets],
    reason: STILL_LOOKING_ADVICE,
  });
}

function describeFigures(call: OverlayCall, output: OverlayOutput): OverlayOutput {
  if (call.droppedFigureCount === 0) {
    return output;
  }

  return {
    ...output,
    droppedFigureCount: call.droppedFigureCount,
    reason: [output.reason, describeDroppedFigures(call.droppedFigureCount)]
      .filter(Boolean)
      .join(" "),
  };
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, milliseconds);
  });
}
