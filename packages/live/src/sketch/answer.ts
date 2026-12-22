import { MAXIMUM_STROKE_COUNT } from "@ovr/contracts/sketch/schema";
import type { SketchAnswer, SketchStroke } from "@ovr/contracts/sketch/schema";
import { ModelSketchSchema } from "@ovr/live/sketch/schema";
import type { AnsweredDrawing } from "@ovr/live/sketch/schema";

export function parseSketchAnswer(answerText: string, drawingCount: number): SketchAnswer {
  const answered = readAnsweredDrawings(answerText);
  const drawings = Array.from({ length: drawingCount }, (_, index) =>
    selectStrokes(answered, index),
  );

  if (drawings.every((strokes) => strokes.length === 0)) {
    throw new Error("Sketch answer is malformed: nothing can be drawn");
  }

  return { drawings };
}

function readAnsweredDrawings(answerText: string): (AnsweredDrawing | null)[] {
  try {
    return ModelSketchSchema.parse(JSON.parse(answerText)).drawings;
  } catch (error) {
    throw new Error("Sketch answer is malformed", { cause: error });
  }
}

function selectStrokes(answered: (AnsweredDrawing | null)[], index: number): SketchStroke[] {
  const drawing = answered.find(
    (candidate, position) => candidate !== null && (candidate.index ?? position) === index,
  );
  const strokes = drawing?.strokes.filter((stroke) => stroke !== null) ?? [];

  return strokes.slice(0, MAXIMUM_STROKE_COUNT);
}
