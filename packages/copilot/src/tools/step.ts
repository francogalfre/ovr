import { z } from "zod";

import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import type { DrawingStore } from "@ovr/contracts/overlay/drawing";
import type { TaskStep, TaskThing } from "@ovr/contracts/guide/task";
import type { TaskMachine } from "@ovr/shared/guide/schema";
import { removeHands } from "@ovr/drawing/hands/store";
import { HANDS_TOOL_NAME } from "@ovr/shared/tools/hands";
import { MAXIMUM_HAND_COUNT } from "@ovr/contracts/hands/limits";
import { OVERLAY_TOOL_NAME } from "@ovr/shared/tools/overlay";
import { SKETCH_TOOL_NAME } from "@ovr/shared/tools/sketch";
import { guardDrawingStore } from "@ovr/copilot/session/guard";
import { loadOverlayTool } from "@ovr/copilot/tools/marking";
import type { StepDrawingReport, ToolDependencies } from "@ovr/copilot/tools/schema";
import { answerSketchToolCall } from "@ovr/copilot/tools/sketch";

const STEP_CALL_PREFIX = "step-";

const DrawingAnswerSchema = z.object({ missing: z.array(z.string()) });

const HandsAnswerSchema = z.union([
  z.object({ stillLooking: z.array(z.string()) }).transform(() => ({ missing: [] })),
  z.object({ shown: z.array(z.json()), missing: z.array(z.string()).default([]) }),
  z.object({ error: z.string(), missing: z.array(z.string()) }),
]);

export function removeStepDrawings(drawingStore: DrawingStore): void {
  for (const { drawing } of drawingStore.getDrawings()) {
    if (drawing.id.startsWith(STEP_CALL_PREFIX)) {
      drawingStore.removeDrawing(drawing.id);
    }
  }
}

export async function drawStep(
  callId: string,
  machine: TaskMachine,
  dependencies: ToolDependencies,
): Promise<StepDrawingReport> {
  const step = machine.current();

  removeStepDrawings(dependencies.drawingStore);
  removeHands(dependencies.drawingStore);
  dependencies.handsStore.begin();

  if (step === null) {
    return { missing: [] };
  }

  const changeCount = dependencies.taskStore.getChangeCount();
  const stepDependencies = {
    ...dependencies,
    drawingStore: guardDrawingStore(
      keepOtherDrawings(dependencies.drawingStore),
      () => dependencies.taskStore.getChangeCount() === changeCount,
      () => true,
    ),
  };
  const acted = step.draw
    .filter((thing) => thing.movement !== undefined)
    .slice(0, MAXIMUM_HAND_COUNT);
  const rest = { ...step, draw: step.draw.filter((thing) => !acted.includes(thing)) };
  const drawing = Promise.all([
    showHands(callId, acted, stepDependencies),
    markThings(callId, rest, stepDependencies),
    showPictures(callId, rest, stepDependencies),
  ]).then((missing) => ({ missing: missing.flat() }));

  return raceDeadline(drawing, dependencies.drawingDeadlineInMilliseconds);
}

function keepOtherDrawings(drawingStore: DrawingStore): DrawingStore {
  return {
    ...drawingStore,
    removeDrawing: (id) => {
      if (id.startsWith(STEP_CALL_PREFIX)) {
        drawingStore.removeDrawing(id);
      }
    },
  };
}

function raceDeadline(
  drawing: Promise<StepDrawingReport>,
  deadlineInMilliseconds: number,
): Promise<StepDrawingReport> {
  const deadline = Promise.withResolvers<StepDrawingReport>();
  const timeoutId = globalThis.setTimeout(
    () => deadline.resolve({ isStillDrawing: true, missing: [] }),
    deadlineInMilliseconds,
  );

  return Promise.race([
    drawing.finally(() => globalThis.clearTimeout(timeoutId)),
    deadline.promise,
  ]);
}

async function showHands(
  callId: string,
  things: readonly TaskThing[],
  dependencies: ToolDependencies,
): Promise<string[]> {
  if (things.length === 0) {
    return [];
  }

  const hands = things.map(({ name, movement, direction }) => ({
    target: name,
    movement,
    ...(direction !== undefined && { direction }),
  }));
  const { answerHandsToolCall } = await import("@ovr/drawing/hands/tool");
  const output = await answerHandsToolCall(
    {
      callId: `${STEP_CALL_PREFIX}${callId}-hands`,
      name: HANDS_TOOL_NAME,
      arguments: { hands: z.array(z.json()).parse(hands) },
    },
    dependencies,
    { shouldKeep: true },
  );
  const answer = HandsAnswerSchema.safeParse(output);

  return answer.success ? answer.data.missing : things.map((thing) => thing.name);
}

async function markThings(
  callId: string,
  step: TaskStep,
  dependencies: ToolDependencies,
): Promise<string[]> {
  const things = step.draw.filter((thing) => thing.emoji === undefined);
  const figures = step["shapes"] ?? [];

  if (things.length === 0 && figures.length === 0) {
    return [];
  }

  const items = things.map(({ name }) => ({ kind: "box", target: name }));
  const { answerOverlayToolCall } = await loadOverlayTool();
  const output = await answerOverlayToolCall(
    {
      callId: `${STEP_CALL_PREFIX}${callId}-marks`,
      name: OVERLAY_TOOL_NAME,
      arguments: {
        keep: true,
        ...(items.length > 0 && { items }),
        ...(figures.length > 0 && { ["shapes"]: z.array(z.json()).parse(figures) }),
      },
    },
    dependencies,
  );

  return readMissing(output, things);
}

async function showPictures(
  callId: string,
  step: TaskStep,
  dependencies: ToolDependencies,
): Promise<string[]> {
  const things = step.draw.filter((thing) => thing.emoji !== undefined);

  if (things.length === 0) {
    return [];
  }

  const drawings = things.map(({ name, emoji }) => ({ subject: name, label: name, emoji }));
  const output = await answerSketchToolCall(
    {
      callId: `${STEP_CALL_PREFIX}${callId}-pictures`,
      name: SKETCH_TOOL_NAME,
      arguments: { drawings: z.array(z.json()).parse(drawings), placement: "top", size: "small" },
    },
    dependencies,
  );

  return readMissing(output, things);
}

function readMissing(output: LiveToolOutput, things: readonly TaskThing[]): string[] {
  const answer = DrawingAnswerSchema.safeParse(output);

  return answer.success ? answer.data.missing : things.map((thing) => thing.name);
}
