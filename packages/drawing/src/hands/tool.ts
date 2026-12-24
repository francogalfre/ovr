import { HandsArgumentsSchema } from "@ovr/contracts/hands/schema";
import type { HandAction, HandsArguments } from "@ovr/contracts/hands/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { NormalizedBox } from "@ovr/contracts/overlay/schema";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { PointFound } from "@ovr/contracts/point/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { removeHands } from "@ovr/drawing/hands/store";
import type { HandsDependencies, HandsOptions, HandsRun } from "@ovr/drawing/hands/schema";
import { normalizedBox, normalizedPoint } from "@ovr/drawing/overlay/batch";
import { encodeImage } from "@ovr/drawing/overlay/encode";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";

export const HANDS_ANSWER_IN_MILLISECONDS = 3000;

const UNSEEN_BOX_SIDE = 160;

const INVALID_ARGUMENTS_MESSAGE =
  "Hands arguments are invalid. Send hands, each with a target and a movement.";

const UNSUPPORTED_MESSAGE = "Hands cannot be drawn on this device. Explain it in words.";

const REPLACED_MESSAGE = "These hands were cleared or replaced before they were ready.";

const FAILED_MESSAGE = "The hands could not be shown. Explain it in words or try once more.";

const NOT_FOUND_MESSAGE =
  "The thing is not in view, so no hands are shown. Ask the user to show it, then try once.";

const PREPARING_MESSAGE = "The hands appear in a moment. Keep explaining and do not call again.";

export async function answerHandsToolCall(
  toolCall: LiveToolCall,
  dependencies: HandsDependencies,
  { shouldKeep }: HandsOptions = { shouldKeep: false },
): Promise<LiveToolOutput> {
  const parsed = HandsArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsed.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  try {
    dependencies.checkSolidSupport();
  } catch {
    return { error: UNSUPPORTED_MESSAGE };
  }

  removeHands(dependencies.drawingStore);

  const run: HandsRun = {
    callId: toolCall.callId,
    request: parsed.data,
    dependencies,
    shouldKeep,
    generation: dependencies.handsStore.begin(),
    clearCount: dependencies.solidStore.readClearCount(),
  };
  const preparing = dependencies.solidClock
    .wait(HANDS_ANSWER_IN_MILLISECONDS)
    .then(() => ({ preparing: PREPARING_MESSAGE }));

  return Promise.race([present(run), preparing]);
}

async function present(run: HandsRun): Promise<LiveToolOutput> {
  try {
    const found = await locateTargets(run);

    if (!isStillWanted(run)) {
      return { error: REPLACED_MESSAGE };
    }

    return showHands(run, found);
  } catch {
    (run.dependencies.logger ?? NOOP_LOGGER)
      .withScope("hands")
      .warn("hands.failed", { callId: run.callId });

    return { error: FAILED_MESSAGE };
  }
}

function isStillWanted({ generation, clearCount, dependencies }: HandsRun): boolean {
  return (
    dependencies.handsStore.isCurrent(generation) &&
    dependencies.solidStore.readClearCount() === clearCount
  );
}

async function locateTargets({ request, dependencies }: HandsRun) {
  const labels = new Map(request.hands.map(({ target }) => [normalizeTarget(target), target]));
  const reference = dependencies.captureReference?.() ?? null;
  const image = await encodeImage(await dependencies.capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS));
  const response = await dependencies.findPoints({
    provider: dependencies.provider,
    apiKey: dependencies.apiKey,
    image: image.base64,
    labels: [...labels.values()],
  });
  const points = new Map(response.found.map((found) => [normalizeTarget(found.label), found]));

  return { points, reference };
}

function showHands(
  run: HandsRun,
  { points, reference }: Awaited<ReturnType<typeof locateTargets>>,
): LiveToolOutput {
  const shown: HandAction[] = [];
  const missing: string[] = [];

  for (const [index, action] of run.request.hands.entries()) {
    const found = points.get(normalizeTarget(action.target));

    if (found === undefined) {
      missing.push(action.target);
      continue;
    }

    addHand({ run, action, index, found, reference });
    shown.push(action);
  }

  return describeHands(shown, missing);
}

type Addition = {
  run: HandsRun;
  action: HandAction;
  index: number;
  found: PointFound;
  reference: Awaited<ReturnType<typeof locateTargets>>["reference"];
};

function addHand({ run, action, index, found, reference }: Addition): void {
  const { dependencies, request, callId } = run;
  const id = `${callId}-hands-${index + 1}`;
  const order: HandsArguments["order"] = request.order;

  dependencies.handsStore.add(id, { action, order, index, showId: callId });
  dependencies.drawingStore.addDrawing(
    {
      id,
      kind: "box",
      style: "normal",
      target: action.target,
      box: selectBox(found),
      isAnchorOnly: true,
    },
    reference,
  );

  if (run.shouldKeep) {
    dependencies.drawingStore.keepDrawing(id);
  }
}

function selectBox(found: PointFound): NormalizedBox {
  if (found.box !== undefined) {
    return normalizedBox(found.box);
  }

  const center = normalizedPoint(found.point);

  return {
    x: center.x - UNSEEN_BOX_SIDE / 2,
    y: center.y - UNSEEN_BOX_SIDE / 2,
    width: UNSEEN_BOX_SIDE,
    height: UNSEEN_BOX_SIDE,
  };
}

function describeHands(shown: readonly HandAction[], missing: string[]): LiveToolOutput {
  if (shown.length === 0) {
    return { error: NOT_FOUND_MESSAGE, missing };
  }

  const described = shown.map(({ hand, target, movement, direction }) => ({
    hand,
    target,
    movement,
    direction,
  }));

  return missing.length === 0 ? { shown: described } : { shown: described, missing };
}
