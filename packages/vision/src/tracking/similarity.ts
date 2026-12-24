/*
  Fits translation, scale and rotation to matched patches. The first pair is the
  anchor patch: every guess goes through it, so patches on a still background can
  never drag a mark away from an object that moved.
*/
import {
  MAXIMUM_POSE_SCALE,
  MAXIMUM_SCALE_STEP,
  MAXIMUM_TURN_STEP_IN_RADIANS,
  MINIMUM_POSE_INLIER_COUNT,
  MINIMUM_POSE_SCALE,
  MINIMUM_POSE_SPREAD_IN_PIXELS,
  POSE_DEADBAND,
  POSE_INLIER_DISTANCE_IN_PIXELS,
} from "@ovr/vision/tracking/limits";
import { applyPose, measureScale, measureTurn, placePose } from "@ovr/vision/tracking/pose";
import type { PointPair, Pose } from "@ovr/vision/tracking/schema";

function fitPairs(pairs: readonly PointPair[]): Pose | null {
  const count = pairs.length;
  const center = { x: 0, y: 0 };
  const moved = { x: 0, y: 0 };

  for (const { from, to } of pairs) {
    center.x += from.x / count;
    center.y += from.y / count;
    moved.x += to.x / count;
    moved.y += to.y / count;
  }

  let along = 0;
  let across = 0;
  let spread = 0;

  for (const { from, to } of pairs) {
    const x = from.x - center.x;
    const y = from.y - center.y;

    along += x * (to.x - moved.x) + y * (to.y - moved.y);
    across += x * (to.y - moved.y) - y * (to.x - moved.x);
    spread += x * x + y * y;
  }

  if (spread < count * MINIMUM_POSE_SPREAD_IN_PIXELS ** 2) {
    return null;
  }

  return placePose({ cosine: along / spread, sine: across / spread, x: 0, y: 0 }, center, moved);
}

function listInliers(pose: Pose, pairs: readonly PointPair[]): PointPair[] {
  return pairs.filter(({ from, to }) => {
    const expected = applyPose(pose, from);

    return Math.hypot(expected.x - to.x, expected.y - to.y) <= POSE_INLIER_DISTANCE_IN_PIXELS;
  });
}

function findAgreeingPairs(pairs: readonly PointPair[]): PointPair[] {
  const [anchor, ...rest] = pairs;
  let best: PointPair[] = [];

  if (anchor === undefined) {
    return best;
  }

  for (const [index, other] of rest.entries()) {
    for (const third of rest.slice(index + 1)) {
      const guess = fitPairs([anchor, other, third]);
      const inliers = guess === null ? [] : listInliers(guess, pairs);

      if (inliers[0] === anchor && inliers.length > best.length) {
        best = inliers;
      }
    }
  }

  return best;
}

function isPlausible(pose: Pose, previous: Pose): boolean {
  const scale = measureScale(pose);
  const step = scale / measureScale(previous);
  const turn = measureTurn(pose) - measureTurn(previous);

  return (
    scale >= MINIMUM_POSE_SCALE &&
    scale <= MAXIMUM_POSE_SCALE &&
    step <= MAXIMUM_SCALE_STEP &&
    step >= 1 / MAXIMUM_SCALE_STEP &&
    Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= MAXIMUM_TURN_STEP_IN_RADIANS
  );
}

export function countAgreeingPairs(pose: Pose, pairs: readonly PointPair[]): number {
  return listInliers(pose, pairs).length;
}

function isSameTurnAndScale(first: Pose, second: Pose): boolean {
  return Math.hypot(first.cosine - second.cosine, first.sine - second.sine) < POSE_DEADBAND;
}

export function fitPose(pairs: readonly PointPair[], previous: Pose): Pose {
  const [anchor] = pairs;

  if (anchor === undefined) {
    return previous;
  }

  const shifted = placePose(previous, anchor.from, anchor.to);
  const inliers = findAgreeingPairs(pairs);
  const fitted = inliers.length < MINIMUM_POSE_INLIER_COUNT ? null : fitPairs(inliers);
  const isUseful =
    fitted !== null &&
    isPlausible(fitted, previous) &&
    !isSameTurnAndScale(fitted, previous) &&
    inliers.length >= listInliers(shifted, pairs).length;

  return isUseful ? fitted : shifted;
}
