import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger, Span } from "@ovr/observability/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { Drawing, DrawingStore } from "@ovr/contracts/overlay/drawing";
import { OverlayArgumentsSchema } from "@ovr/contracts/overlay/schema";
import type { OverlayOutput } from "@ovr/contracts/overlay/schema";
import { findPoints } from "@ovr/live/point/point";
import type { PointFetcher, PointFound } from "@ovr/contracts/point/schema";

import { buildDrawingBatch } from "@ovr/drawing/overlay/batch";
import { describeOverlayFailure, OverlayFailureSchema } from "@ovr/drawing/overlay/failure";
import { encodeImage } from "@ovr/drawing/overlay/encode";
import { assignInks, recolorMarks } from "@ovr/drawing/overlay/ink";
import { describeDroppedFigures, reportMissing } from "@ovr/drawing/overlay/report";
import type {
  DrawingAddition,
  LocatedTargets,
  OverlayLookupRequest,
  OverlayCapture,
  OverlayCaptureResult,
  OverlayPointLookup,
  OverlayToolDependencies,
} from "@ovr/drawing/overlay/schema";
import {
  chunkTargets,
  collectOutlineTargets,
  collectTargets,
  normalizeTarget,
} from "@ovr/drawing/overlay/targets";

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

    const overlayArguments = OverlayArgumentsSchema.parse(toolCall.arguments);
    const figures = overlayArguments["shapes"]?.figures ?? [];
    const droppedFigureCount = overlayArguments["shapes"]?.droppedCount ?? 0;
    const targets = collectTargets(overlayArguments.items);

    logger.info("overlay.targets", { callId: toolCall.callId, targetCount: targets.length });

    const lookup = { targets, outlineTargets: collectOutlineTargets(overlayArguments.items) };
    const { points, reference } = await locateTargets(lookup, dependencies, span);
    const batch = buildDrawingBatch(toolCall.callId, overlayArguments.items, points, figures);

    recolorMarks(batch.drawings, dependencies.drawingStore);

    const addition = {
      drawings: assignInks(batch.drawings, dependencies.drawingStore.getDrawings()),
      reference,
      shouldKeep: overlayArguments.keep === true,
    };

    addDrawings(addition, dependencies.drawingStore, span);

    const output: OverlayOutput = {
      drawn: batch.drawings.map((drawing) => drawing.id),
      missing: batch.missing,
      ...reportMissing(batch),
    };

    if (droppedFigureCount > 0) {
      output.droppedFigureCount = droppedFigureCount;
      output.reason = [output.reason, describeDroppedFigures(droppedFigureCount)]
        .filter(Boolean)
        .join(" ");
    }

    logger.diagnostic("overlay.result", { callId: toolCall.callId, output });
    span.end({ drawnCount: output.drawn.length, missingCount: output.missing.length });

    return output;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Could not draw the camera mark"));
    throw error;
  }
}

async function locateTargets(
  lookup: OverlayLookupRequest,
  dependencies: OverlayToolDependencies,
  parentSpan: Span,
): Promise<LocatedTargets> {
  if (lookup.targets.length === 0) {
    return { points: new Map(), reference: null };
  }

  const reference = dependencies.captureReference?.() ?? null;
  const image = await captureImage(dependencies.capture, parentSpan);
  const points = await findOverlayPoints(lookup, image.base64, dependencies, parentSpan);

  return { points, reference };
}

async function captureImage(
  capture: OverlayCapture,
  parentSpan: Span,
): Promise<OverlayCaptureResult> {
  const span = parentSpan.span("overlay.capture", {
    widthInPixels: OVERLAY_CAPTURE_WIDTH_IN_PIXELS,
  });

  try {
    const image = await capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS);
    const result = await encodeImage(image);

    span.end({ mimeType: image.type, sizeInBytes: result.sizeInBytes });

    return result;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Could not capture the camera frame"));
    throw error;
  }
}

async function findOverlayPoints(
  lookup: OverlayLookupRequest,
  image: string,
  dependencies: OverlayToolDependencies,
  parentSpan: Span,
): Promise<Map<string, PointFound>> {
  const { targets, outlineTargets } = lookup;
  const span = parentSpan.span("overlay.points", { targetCount: targets.length });

  const parentSpanReference = span.spanId === null ? {} : { parentSpanId: span.spanId };

  parentSpan.diagnostic("overlay.points.labels", { labels: targets });

  try {
    const responses = await Promise.all(
      chunkTargets(targets).map((labels) =>
        dependencies.findPoints({
          provider: dependencies.provider,
          apiKey: dependencies.apiKey,
          image,
          labels,
          ...selectOutlineLabels(labels, outlineTargets),
          ...parentSpanReference,
        }),
      ),
    );
    const points = new Map<string, PointFound>();

    for (const response of responses) {
      for (const pointFound of response.found) {
        points.set(normalizeTarget(pointFound.label), pointFound);
      }
    }

    span.end({ foundCount: points.size });

    return points;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Could not find points for the overlay"));
    throw error;
  }
}

function selectOutlineLabels(
  labels: readonly string[],
  outlineTargets: ReadonlySet<string>,
): { outlineLabels?: string[] } {
  const outlineLabels = labels.filter((label) => outlineTargets.has(normalizeTarget(label)));

  return outlineLabels.length === 0 ? {} : { outlineLabels };
}

function addDrawings(addition: DrawingAddition, store: DrawingStore, parentSpan: Span): void {
  const { drawings } = addition;
  const span = parentSpan.span("overlay.store", { count: drawings.length });

  try {
    for (const drawing of drawings) {
      addDrawing(drawing, addition, store);
    }

    span.end({
      addedIds: drawings.map((drawing) => drawing.id),
      kinds: drawings.map((drawing) => drawing.kind),
    });
    parentSpan.diagnostic("overlay.drawings", {
      drawings: drawings.map((drawing) => ({
        id: drawing.id,
        kind: drawing.kind,
        target: drawing.target,
        style: drawing.style,
      })),
    });
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Could not add the drawings"));
    throw error;
  }
}

function addDrawing(drawing: Drawing, addition: DrawingAddition, store: DrawingStore): void {
  store.addDrawing(drawing, addition.reference);

  if (addition.shouldKeep) {
    store.keepDrawing(drawing.id);
  }
}
