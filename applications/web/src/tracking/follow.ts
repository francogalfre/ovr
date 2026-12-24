import {
  POSE_DEADBAND,
  TRACKING_BLUR_HOLD_IN_MILLISECONDS,
  TRACKING_MINIMUM_AGREEMENT_COUNT,
  TRACKING_MINIMUM_MOTION_IN_PIXELS,
  TRACKING_STRONG_CONFIDENCE,
} from "@/tracking/limits";
import { blurredTemplate, locateAnchor } from "@/tracking/observe";
import { applyPose } from "@/tracking/pose";
import type { PatchCluster, PatchObservation, Pose, SearchFrames } from "@/tracking/schema";
import { countAgreeingPairs, fitPose } from "@/tracking/similarity";
import { warpPatch } from "@/tracking/warp";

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

  return observations.length >= minimumCount;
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

function followSharp(
  frames: SearchFrames,
  cluster: PatchCluster,
): { pose: Pose; observations: readonly PatchObservation[] } | null {
  const located = locateAnchor(frames, cluster, (patch) => patch.template);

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

function followBlurred(
  frames: SearchFrames,
  cluster: PatchCluster,
  nowInMilliseconds: number,
): { pose: Pose; observations: readonly PatchObservation[] } | null {
  const located = locateAnchor(frames, cluster, blurredTemplate(motionAngle(cluster)));

  if (located === null) {
    return null;
  }

  const observations = keepStrongObservations(located);

  if (!isUsable(observations, cluster)) {
    return null;
  }

  const pose = fitObserved(observations, cluster.pose);

  if (pose === null) {
    return null;
  }

  cluster.blurStartedAtInMilliseconds ??= nowInMilliseconds;

  if (
    nowInMilliseconds - cluster.blurStartedAtInMilliseconds >
    TRACKING_BLUR_HOLD_IN_MILLISECONDS
  ) {
    return null;
  }

  return { pose, observations };
}

export function followCluster(
  frames: SearchFrames,
  cluster: PatchCluster,
  nowInMilliseconds = 0,
): Pose | null {
  const sharp = followSharp(frames, cluster);

  if (sharp !== null) {
    cluster.blurStartedAtInMilliseconds = null;

    return acceptPose(cluster, sharp.pose, sharp.observations);
  }

  const blurred = followBlurred(frames, cluster, nowInMilliseconds);

  return blurred === null ? null : acceptPose(cluster, blurred.pose, blurred.observations);
}
