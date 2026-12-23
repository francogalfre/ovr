import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { locateTemplate } from "@/tracking/locate";
import {
  POSE_DEADBAND,
  TRACKING_DETAIL_SEARCH_RADIUS_IN_PIXELS,
  TRACKING_NEAR_SEARCH_CONFIDENCE,
  TRACKING_NEAR_SEARCH_RADIUS_IN_PIXELS,
} from "@/tracking/limits";
import { findGrayPatchInFrame, isTrackingMatchConfident } from "@/tracking/match";
import { applyPose } from "@/tracking/pose";
import { refinePeak } from "@/tracking/refine";
import type {
  ClusterSearch,
  PatchCluster,
  PointPair,
  Pose,
  SearchFrames,
  TrackedPatch,
} from "@/tracking/schema";
import { fitPose } from "@/tracking/similarity";
import { warpPatch } from "@/tracking/warp";

function refreshTemplate(patch: TrackedPatch, pose: Pose): void {
  const { warpedBy } = patch;

  if (Math.hypot(pose.cosine - warpedBy.cosine, pose.sine - warpedBy.sine) < POSE_DEADBAND) {
    return;
  }

  patch.template = warpPatch(patch, pose);
  patch.warpedBy = pose;
}

function locateAnchor({ cluster, frames }: ClusterSearch): PointPair | null {
  const { main, pose, role } = cluster;
  const expected = applyPose(pose, main.center);
  const center = { x: Math.round(expected.x), y: Math.round(expected.y) };
  const near = findGrayPatchInFrame(
    frames.full,
    main.template,
    center,
    TRACKING_NEAR_SEARCH_RADIUS_IN_PIXELS,
  );
  const template = { role, patch: main.template, center, offset: { x: 0, y: 0 } };
  const found =
    near.confidence >= TRACKING_NEAR_SEARCH_CONFIDENCE
      ? near.center
      : locateTemplate(frames, template);

  return found === null
    ? null
    : { from: main.center, to: refinePeak(frames.full, main.template, found) };
}

function locateDetail(
  frames: SearchFrames,
  patch: TrackedPatch,
  expected: PixelPoint,
): PointPair[] {
  const match = findGrayPatchInFrame(
    frames.full,
    patch.template,
    expected,
    TRACKING_DETAIL_SEARCH_RADIUS_IN_PIXELS,
  );

  return isTrackingMatchConfident(match.confidence)
    ? [{ from: patch.center, to: refinePeak(frames.full, patch.template, match.center) }]
    : [];
}

function locateDetails({ cluster, frames }: ClusterSearch, anchor: PointPair): PointPair[] {
  const { pose, others } = cluster;
  const predicted = applyPose(pose, anchor.from);
  const shift = { x: anchor.to.x - predicted.x, y: anchor.to.y - predicted.y };

  return others.flatMap((patch) => {
    refreshTemplate(patch, pose);

    const expected = applyPose(pose, patch.center);

    return locateDetail(frames, patch, { x: expected.x + shift.x, y: expected.y + shift.y });
  });
}

export function followCluster(frames: SearchFrames, cluster: PatchCluster): Pose | null {
  refreshTemplate(cluster.main, cluster.pose);

  const anchor = locateAnchor({ frames, cluster });

  if (anchor === null) {
    return null;
  }

  return fitPose([anchor, ...locateDetails({ frames, cluster }, anchor)], cluster.pose);
}
