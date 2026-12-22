import { SketchArgumentsSchema } from "@ovr/contracts/sketch/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { FigureDrawing } from "@ovr/contracts/overlay/drawing";
import type { SketchAnswer, SketchArguments } from "@ovr/contracts/sketch/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { placeSketch } from "@/tools/place";
import type { ToolDependencies } from "@/tools/schema";

const INVALID_ARGUMENTS_MESSAGE =
  "Sketch arguments are invalid. Send a short subject and an optional placement: center, left, right, top or bottom.";

const SKETCH_FAILED_MESSAGE = "Could not draw the sketch. Tell the user or try once more.";

export async function answerSketchToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = SketchArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  try {
    return await drawSketch(toolCall.callId, parsedArguments.data, dependencies);
  } catch {
    const logger = (dependencies.logger ?? NOOP_LOGGER).withScope("sketch");

    logger.warn("sketch.failed", { callId: toolCall.callId });

    return { error: SKETCH_FAILED_MESSAGE };
  }
}

async function drawSketch(
  callId: string,
  sketchArguments: SketchArguments,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const answer = await dependencies.findSketch({
    provider: dependencies.provider,
    apiKey: dependencies.apiKey,
    subject: sketchArguments.subject,
  });
  const drawing = buildSketchDrawing(callId, sketchArguments, answer, dependencies);

  dependencies.drawingStore.addDrawing(drawing);
  dependencies.drawingStore.keepDrawing(drawing.id);

  return { drawn: [drawing.id], missing: [] };
}

function buildSketchDrawing(
  callId: string,
  sketchArguments: SketchArguments,
  answer: SketchAnswer,
  dependencies: ToolDependencies,
): FigureDrawing {
  return {
    id: `${callId}-sketch`,
    kind: "figure",
    style: "normal",
    target: sketchArguments.subject,
    figures: placeSketch({
      strokes: answer.strokes,
      placement: sketchArguments.placement,
      frameSize: dependencies.readFrameSize(),
      isMirrored: dependencies.isMirrored,
    }),
  };
}
