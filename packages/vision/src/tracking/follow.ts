import {
  POSE_DEADBAND,
  TRACKING_BLUR_HOLD_IN_MILLISECONDS,
  TRACKING_MINIMUM_AGREEMENT_COUNT,
  TRACKING_MINIMUM_MOTION_IN_PIXELS,
  TRACKING_STRONG_CONFIDENCE,
} from "@ovr/vision/tracking/limits";
import { blurredTemplate, locateAnchor } from "@ovr/vision/tracking/observe";
import { applyPose } from "@ovr/vision/tracking/pose";
import type {
  PatchCluster,
  PatchFollow,
  PatchObservation,
  PatchTemplateFor,
  Pose,
  SearchFrames,
} from "@ovr/vision/tracking/schema";
import { countAgreeingPairs, fitPose } from "@ovr/vision/tracking/similarity";
import { warpPatch } from "@ovr/vision/tracking/warp";

function refreshTemplate(patch: PatchObservation["patch"], pose: Pose): void {
  const { warpedBy } = patch;

  if (Math.hypot(pose.cosine - warpedBy.cosine, pose.sine - warpedBy.sine) < POSE_DEADBAND) {
    return;
  }

  patch.template = warpPatch(patch, pose);
  patch.warpedBy = pose;
}

function keepStrongObservations(
  observations: readonly PatchObservation[],
): readonly PatchObservation[] {
  const strong = observations.filter(
    (observation) => observation.confidence >= TRACKING_STRONG_CONFIDENCE,
  );

  return strong.length >= TRACKING_MINIMUM_AGREEMENT_COUNT ? strong : observations;
}

function isUsable(observations: readonly PatchObservation[], cluster: PatchCluster): boolean {
  const minimumCount = cluster.others.length > 0 ? TRACKING_MINIMUM_AGREEMENT_COUNT : 1;

  if (observations.length >= minimumCount) {
    return true;
  }

  const [only] = observations;

  return (
    observations.length === 1 &&
    only !== undefined &&
    only.patch === cluster.main &&
    !only.isWide &&
    only.confidence >= TRACKING_STRONG_CONFIDENCE
  );
}

function fitObserved(observations: readonly PatchObservation[], previous: Pose): Pose | null {
  const pairs = observations.map((observation) => observation.pair);

  if (pairs.length === 0) {
    return null;
  }

  const pose = fitPose(pairs, previous);

  if (pairs.length >= 2 && countAgreeingPairs(pose, pairs) < TRACKING_MINIMUM_AGREEMENT_COUNT) {
    return null;
  }

  return pose;
}

function motionAngle(cluster: PatchCluster): number {
  const distance = Math.hypot(cluster.motion.x, cluster.motion.y);

  return distance < TRACKING_MINIMUM_MOTION_IN_PIXELS
    ? 0
    : Math.atan2(cluster.motion.y, cluster.motion.x);
}

function acceptPose(
  cluster: PatchCluster,
  pose: Pose,
  observations: readonly PatchObservation[],
): Pose {
  const previous = cluster.pose;
  const before = applyPose(previous, cluster.main.center);
  const after = applyPose(pose, cluster.main.center);

  cluster.motion = { x: after.x - before.x, y: after.y - before.y };

  for (const observation of observations) {
    refreshTemplate(observation.patch, pose);
  }

  return pose;
}

function followTemplate(
  frames: SearchFrames,
  cluster: PatchCluster,
  templateFor: PatchTemplateFor,
): PatchFollow | null {
  const located = locateAnchor(frames, cluster, templateFor);

  if (located === null) {
    return null;
  }

  const observations = keepStrongObservations(located);

  if (!isUsable(observations, cluster)) {
    return null;
  }

  const pose = fitObserved(observations, cluster.pose);

  return pose === null ? null : { pose, observations };
}

function shareOf(cluster: PatchCluster, observations: readonly PatchObservation[]): number {
  return observations.length / (1 + cluster.others.length);
}

export function followCluster(
  frames: SearchFrames,
  cluster: PatchCluster,
  nowInMilliseconds: number,
): Pose | null {
  const sharp = followTemplate(frames, cluster, (patch) => patch.template);

  if (sharp !== null) {
    cluster.blurStartedAtInMilliseconds = null;
    cluster.matchedShare = shareOf(cluster, sharp.observations);

    return acceptPose(cluster, sharp.pose, sharp.observations);
  }

  const blurStartedAt = cluster.blurStartedAtInMilliseconds;

  if (
    blurStartedAt !== null &&
    nowInMilliseconds - blurStartedAt > TRACKING_BLUR_HOLD_IN_MILLISECONDS
  ) {
    cluster.matchedShare = 0;

    return null;
  }

  const blurred = followTemplate(frames, cluster, blurredTemplate(motionAngle(cluster)));

  if (blurred === null) {
    cluster.matchedShare = 0;

    return null;
  }

  cluster.blurStartedAtInMilliseconds ??= nowInMilliseconds;
  cluster.matchedShare = shareOf(cluster, blurred.observations);

  return acceptPose(cluster, blurred.pose, blurred.observations);
}
