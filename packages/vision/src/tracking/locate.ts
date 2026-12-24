import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { TRACKING_WIDE_SEARCH_MINIMUM_CONFIDENCE } from "@ovr/vision/tracking/limits";
import type { PatchTemplate, SearchFrames } from "@ovr/vision/tracking/schema";
import { findGrayPatchAnywhere, shrinkGrayFrame } from "@ovr/vision/tracking/wide";

export function locateAnywhere(frames: SearchFrames, template: PatchTemplate): PixelPoint | null {
  frames.small ??= shrinkGrayFrame(frames.full);

  const match = findGrayPatchAnywhere(frames.full, frames.small, template.patch);

  if (match === null || match.confidence < TRACKING_WIDE_SEARCH_MINIMUM_CONFIDENCE) {
    return null;
  }

  return match.center;
}
