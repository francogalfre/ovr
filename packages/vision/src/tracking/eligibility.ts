import type { Drawing } from "@ovr/contracts/overlay/drawing";
import { FREEFORM_TARGET } from "@ovr/drawing/overlay/limits";

export function doesDrawingTrack(drawing: Drawing): boolean {
  if (drawing.kind === "diagram") {
    return false;
  }

  return drawing.kind !== "figure" || drawing.target === FREEFORM_TARGET;
}
