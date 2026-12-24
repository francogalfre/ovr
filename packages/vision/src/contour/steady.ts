import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import { CORRECTION_MOTION_THRESHOLD } from "@ovr/vision/contour/limits";

export function hasViewMoved(previous: ReferenceFrame, current: ReferenceFrame): boolean {
  if (previous.width !== current.width || previous.height !== current.height) {
    return true;
  }

  if (previous.pixels.length === 0) {
    return false;
  }

  let totalDifference = 0;

  for (let index = 0; index < previous.pixels.length; index += 1) {
    totalDifference += Math.abs((previous.pixels[index] ?? 0) - (current.pixels[index] ?? 0));
  }

  return totalDifference / previous.pixels.length >= CORRECTION_MOTION_THRESHOLD;
}
