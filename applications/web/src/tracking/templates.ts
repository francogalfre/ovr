import type { Drawing } from "@ovr/contracts/overlay/drawing";

import { videoPointFromNormalizedPoint } from "@/overlay/project";
import { TRACKING_PATCH_SIZE_IN_PIXELS } from "@/tracking/limits";
import { extractGrayPatch } from "@/tracking/match";
import type { DrawingTarget, GrayFrame, PatchTemplate } from "@/tracking/schema";
import { listDrawingTargets } from "@/tracking/targets";
import { isPatchTrackable } from "@/tracking/texture";

function clampToPatchArea(coordinate: number, frameLength: number): number {
  const halfSize = TRACKING_PATCH_SIZE_IN_PIXELS / 2;

  return Math.min(Math.max(Math.round(coordinate), halfSize), frameLength - halfSize);
}

function buildTemplate(target: DrawingTarget, frame: GrayFrame): PatchTemplate | null {
  const point = videoPointFromNormalizedPoint(target.point, frame);
  const center = {
    x: clampToPatchArea(point.x, frame.width),
    y: clampToPatchArea(point.y, frame.height),
  };
  const patch = extractGrayPatch(frame, center, TRACKING_PATCH_SIZE_IN_PIXELS);

  if (patch === null || !isPatchTrackable(patch)) {
    return null;
  }

  const offset = { x: point.x - center.x, y: point.y - center.y };

  return { role: target.role, patch, center, offset };
}

export function buildTemplates(drawing: Drawing, frame: GrayFrame): PatchTemplate[] {
  return listDrawingTargets(drawing).flatMap((target) => {
    const template = buildTemplate(target, frame);

    return template === null ? [] : [template];
  });
}
