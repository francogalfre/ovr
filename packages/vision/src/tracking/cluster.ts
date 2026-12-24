import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  TRACKING_DETAIL_PATCH_SIZE_IN_PIXELS,
  TRACKING_PATCH_SIZE_IN_PIXELS,
} from "@ovr/vision/tracking/limits";
import { extractGrayPatch } from "@ovr/vision/tracking/match";
import { STILL_POSE } from "@ovr/vision/tracking/pose";
import type {
  GrayFrame,
  PatchCluster,
  PatchTemplate,
  TrackedPatch,
} from "@ovr/vision/tracking/schema";
import { pickDetailSpots } from "@ovr/vision/tracking/spots";
import { buildTemplates } from "@ovr/vision/tracking/templates";
import { cropSource } from "@ovr/vision/tracking/warp";

function createPatch(frame: GrayFrame, center: PixelPoint, size: number): TrackedPatch[] {
  const template = extractGrayPatch(frame, center, size);

  return template === null
    ? []
    : [{ center, template, source: cropSource(frame, center, size), warpedBy: STILL_POSE }];
}

function buildCluster(drawing: Drawing, anchor: PatchTemplate, frame: GrayFrame): PatchCluster[] {
  const target = { x: anchor.center.x + anchor.offset.x, y: anchor.center.y + anchor.offset.y };
  const spots = pickDetailSpots(drawing, target, anchor.center, frame);
  const others = spots.flatMap((spot) =>
    createPatch(frame, spot, TRACKING_DETAIL_PATCH_SIZE_IN_PIXELS),
  );

  return createPatch(frame, anchor.center, TRACKING_PATCH_SIZE_IN_PIXELS).map((main) => ({
    role: anchor.role,
    target,
    main,
    others,
    pose: STILL_POSE,
    reportedPose: STILL_POSE,
    motion: { x: 0, y: 0 },
    blurStartedAtInMilliseconds: null,
    matchedShare: 1,
  }));
}

export function buildClusters(drawing: Drawing, frame: GrayFrame): PatchCluster[] {
  return buildTemplates(drawing, frame).flatMap((anchor) => buildCluster(drawing, anchor, frame));
}
