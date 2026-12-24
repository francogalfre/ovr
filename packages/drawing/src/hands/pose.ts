export type FingerAngles = readonly [bend: number, spread: number, middle: number, end: number];

export type ThumbAngles = readonly [
  out: number,
  fore: number,
  roll: number,
  knuckle: number,
  end: number,
];

export type Pose = {
  readonly thumb: ThumbAngles;
  readonly index: FingerAngles;
  readonly middle: FingerAngles;
  readonly ring: FingerAngles;
  readonly pinky: FingerAngles;
};

type Limit = readonly [low: number, high: number];

export const FINGER_LIMITS: readonly [Limit, Limit, Limit, Limit] = [
  [-15, 90],
  [-18, 18],
  [0, 105],
  [0, 80],
];

export const THUMB_LIMITS: readonly [Limit, Limit, Limit, Limit, Limit] = [
  [5, 65],
  [-5, 60],
  [0, 90],
  [-5, 60],
  [-15, 80],
];

function limit(angle: number, [low, high]: Limit): number {
  return Math.min(high, Math.max(low, angle));
}

export function limitThumb(angles: readonly number[]): ThumbAngles {
  const at = (index: 0 | 1 | 2 | 3 | 4): number => limit(angles[index] ?? 0, THUMB_LIMITS[index]);

  return [at(0), at(1), at(2), at(3), at(4)];
}

function limitFinger(angles: FingerAngles): FingerAngles {
  const at = (index: 0 | 1 | 2 | 3): number => limit(angles[index], FINGER_LIMITS[index]);

  return [at(0), at(1), at(2), at(3)];
}

export function clampPose(pose: Pose): Pose {
  return {
    thumb: limitThumb(pose.thumb),
    index: limitFinger(pose.index),
    middle: limitFinger(pose.middle),
    ring: limitFinger(pose.ring),
    pinky: limitFinger(pose.pinky),
  };
}

function mix(from: number, to: number, ratio: number): number {
  return from + (to - from) * ratio;
}

function blendFinger(from: FingerAngles, to: FingerAngles, ratio: number): FingerAngles {
  const at = (index: 0 | 1 | 2 | 3): number => mix(from[index], to[index], ratio);

  return [at(0), at(1), at(2), at(3)];
}

function blendThumb(from: ThumbAngles, to: ThumbAngles, ratio: number): ThumbAngles {
  const at = (index: 0 | 1 | 2 | 3 | 4): number => mix(from[index], to[index], ratio);

  return [at(0), at(1), at(2), at(3), at(4)];
}

export function blendPose(from: Pose, to: Pose, ratio: number): Pose {
  return {
    thumb: blendThumb(from.thumb, to.thumb, ratio),
    index: blendFinger(from.index, to.index, ratio),
    middle: blendFinger(from.middle, to.middle, ratio),
    ring: blendFinger(from.ring, to.ring, ratio),
    pinky: blendFinger(from.pinky, to.pinky, ratio),
  };
}
