import type { Drawing } from "@ovr/contracts/overlay/drawing";

import { FREEFORM_TARGET } from "@/overlay/limits";

export function doesDrawingTrack(drawing: Drawing): boolean {
  return drawing.kind !== "figure" || drawing.target === FREEFORM_TARGET;
}
