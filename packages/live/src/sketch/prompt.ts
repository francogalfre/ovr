import { COORDINATE_MAXIMUM, COORDINATE_MINIMUM } from "@ovr/contracts/point/limits";
import { MAXIMUM_STROKE_COUNT, MAXIMUM_STROKE_POINT_COUNT } from "@ovr/contracts/sketch/schema";

export function buildSketchPrompt(subject: string): string {
  return [
    "Draw a simple line icon of the subject below, the way a person sketches it with a marker in a few strokes.",
    `Use a square canvas with coordinates from ${COORDINATE_MINIMUM} to ${COORDINATE_MAXIMUM}. Each point is [x, y], with [${COORDINATE_MINIMUM}, ${COORDINATE_MINIMUM}] at the top left and y growing downward.`,
    `Use at most ${MAXIMUM_STROKE_COUNT} strokes and ${MAXIMUM_STROKE_POINT_COUNT} points per stroke. Fill most of the canvas and keep real proportions.`,
    "Draw the outline first, then only the details that make the subject recognizable. Strokes that touch must share exact coordinates.",
    "Set isSmooth for curved strokes and isClosed for outlines that end where they start. For a circle use at least eight points, smooth and closed.",
    "Do not write letters or words.",
    `Subject: ${subject}`,
  ].join("\n");
}
