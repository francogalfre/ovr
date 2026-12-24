import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import { videoPointFromNormalizedPoint } from "@ovr/drawing/overlay/project";

import { TRACKING_PATCH_SIZE_IN_PIXELS } from "@ovr/vision/tracking/limits";
import { extractGrayPatch } from "@ovr/vision/tracking/match";
import type { DrawingTarget, GrayFrame, PatchTemplate } from "@ovr/vision/tracking/schema";
import { listDrawingTargets } from "@ovr/vision/tracking/targets";
import { isPatchTrackable } from "@ovr/vision/tracking/texture";

function clampToPatchArea(coordinate: number, frameLength: number): number {
  const halfSize = TRACKING_PATCH_SIZE_IN_PIXELS / 2;

  return Math.min(Math.max(Math.round(coordinate), halfSize), frameLength - halfSize);
}

function buildTemplateAt(
  target: DrawingTarget,
  patchPoint: NormalizedPoint,
  frame: GrayFrame,
): PatchTemplate | null {
  const point = videoPointFromNormalizedPoint(target.point, frame);
  const anchor = videoPointFromNormalizedPoint(patchPoint, frame);
  const center = {
    x: clampToPatchArea(anchor.x, frame.width),
    y: clampToPatchArea(anchor.y, frame.height),
  };
  const patch = extractGrayPatch(frame, center, TRACKING_PATCH_SIZE_IN_PIXELS);

  if (patch === null || !isPatchTrackable(patch)) {
    return null;
  }

  const offset = { x: point.x - center.x, y: point.y - center.y };

  return { role: target.role, patch, center, offset };
}

function buildTemplate(target: DrawingTarget, frame: GrayFrame): PatchTemplate | null {
  for (const patchPoint of target.patchPoints ?? [target.point]) {
    const template = buildTemplateAt(target, patchPoint, frame);

    if (template !== null) {
      return template;
    }
  }

  return null;
}

export function buildTemplates(drawing: Drawing, frame: GrayFrame): PatchTemplate[] {
  return listDrawingTargets(drawing).flatMap((target) => {
    const template = buildTemplate(target, frame);

    return template === null ? [] : [template];
  });
}
