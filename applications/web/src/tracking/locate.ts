import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  TRACKING_SEARCH_RADIUS_IN_PIXELS,
  TRACKING_WIDE_SEARCH_MINIMUM_CONFIDENCE,
} from "@/tracking/limits";
import { findGrayPatchInFrame, isTrackingMatchConfident } from "@/tracking/match";
import type { PatchTemplate, SearchFrames, TemplateLocation } from "@/tracking/schema";
import { findGrayPatchAnywhere, shrinkGrayFrame } from "@/tracking/wide";

export function locateAnywhere(frames: SearchFrames, template: PatchTemplate): PixelPoint | null {
  frames.small ??= shrinkGrayFrame(frames.full);

  const match = findGrayPatchAnywhere(frames.full, frames.small, template.patch);

  if (match === null || match.confidence < TRACKING_WIDE_SEARCH_MINIMUM_CONFIDENCE) {
    return null;
  }

  return match.center;
}

export function locateTemplate(
  frames: SearchFrames,
  template: PatchTemplate,
): TemplateLocation | null {
  const match = findGrayPatchInFrame(
    frames.full,
    template.patch,
    template.center,
    TRACKING_SEARCH_RADIUS_IN_PIXELS,
  );

  if (isTrackingMatchConfident(match.confidence)) {
    return { center: match.center, isWide: false };
  }

  const center = locateAnywhere(frames, template);

  return center === null ? null : { center, isWide: true };
}
