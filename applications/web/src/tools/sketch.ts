import type { SketchPicture } from "@ovr/drawing/screen/schema";
import { SketchArgumentsSchema } from "@ovr/contracts/sketch/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { FigureDrawing } from "@ovr/contracts/overlay/drawing";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { SketchAnswer, SketchArguments } from "@ovr/contracts/sketch/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";
import { removeScreenPictures } from "@ovr/drawing/screen/pictures";
import { placeSketches } from "@ovr/drawing/screen/place";
import { describeSketchFailure } from "@ovr/drawing/sketch/reason";

import type { ToolDependencies } from "@/tools/schema";

const INVALID_ARGUMENTS_MESSAGE =
  "Sketch arguments are invalid. Send drawings, each with a short subject.";

export async function answerSketchToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = SketchArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  try {
    return await drawSketches(toolCall.callId, parsedArguments.data, dependencies);
  } catch (error) {
    return reportSketchFailure(
      toolCall.callId,
      error instanceof Error ? error.message : "",
      dependencies,
    );
  }
}

function reportSketchFailure(
  callId: string,
  message: string,
  dependencies: ToolDependencies,
): LiveToolOutput {
  const logger = (dependencies.logger ?? NOOP_LOGGER).withScope("sketch");
  const { reason, advice } = describeSketchFailure(message);

  logger.warn("sketch.failed", { callId, reason });

  return { error: `Could not draw: ${reason}. ${advice}` };
}

async function drawSketches(
  callId: string,
  sketchArguments: SketchArguments,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const roomView =
    sketchArguments.at === null || !dependencies.room.getState().isOn
      ? null
      : dependencies.room.readView();
  const answer = await dependencies.findSketch({
    provider: dependencies.provider,
    apiKey: dependencies.apiKey,
    drawings: sketchArguments.drawings,
  });
  const pictures = collectPictures(sketchArguments, answer);
  const figures = placeSketches({
    pictures,
    placement: sketchArguments.placement,
    at: sketchArguments.at,
    size: sketchArguments.size,
    isMirrored: dependencies.isMirrored,
    ...dependencies.readViewport(),
  });
  const missing = listMissingSubjects(sketchArguments, answer);

  if (roomView !== null && sketchArguments.at !== null) {
    const { placeRoomSketches } = await import("@/room/sketch");
    const inRoom = await placeRoomSketches({
      callId,
      view: roomView,
      at: sketchArguments.at,
      sketches: figures.map((figure, index) => ({
        subject: pictures[index]?.subject ?? "sketch",
        figure,
      })),
      dependencies,
      ...dependencies.readViewport(),
    });

    if (inRoom.length > 0) {
      return { drawn: inRoom, inRoom, missing };
    }
  }

  const drawings = figures.map((figure, index) =>
    buildSketchDrawing(callId, index, pictures, figure, sketchArguments.at === null),
  );

  if (sketchArguments.at === null && drawings.length > 0) {
    removeScreenPictures(dependencies.drawingStore);
  }

  for (const drawing of drawings) {
    dependencies.drawingStore.addDrawing(drawing);
    dependencies.drawingStore.keepDrawing(drawing.id);
  }

  return { drawn: drawings.map((drawing) => drawing.target), missing };
}

function collectPictures(sketchArguments: SketchArguments, answer: SketchAnswer): SketchPicture[] {
  return sketchArguments.drawings.flatMap((drawing, index) => {
    const strokes = answer.drawings[index] ?? [];

    return strokes.length === 0 ? [] : [{ ...drawing, strokes }];
  });
}

function listMissingSubjects(sketchArguments: SketchArguments, answer: SketchAnswer): string[] {
  const unanswered = sketchArguments.drawings.filter(
    (_, index) => (answer.drawings[index] ?? []).length === 0,
  );

  return [...unanswered.map((drawing) => drawing.subject), ...sketchArguments.skippedSubjects];
}

function buildSketchDrawing(
  callId: string,
  index: number,
  pictures: readonly SketchPicture[],
  figure: SketchFigure,
  isScreenPicture: boolean,
): FigureDrawing {
  return {
    id: `${callId}-sketch-${index + 1}`,
    kind: "figure",
    style: "normal",
    target: pictures[index]?.subject ?? "sketch",
    figures: [figure],
    isScreenPicture,
  };
}
