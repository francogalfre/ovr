import type { Vector3 } from "three";

import type { Grip } from "@ovr/contracts/hands/schema";

import { THUMB_LIMITS, blendPose, clampPose, limitThumb } from "@ovr/drawing/hands/pose";
import type { Pose, ThumbAngles } from "@ovr/drawing/hands/pose";
import { JOINT_NAMES } from "@ovr/drawing/hands/skeleton";
import type { FingerName, Skeleton } from "@ovr/drawing/hands/skeleton";
import { solveJoint } from "@ovr/drawing/hands/solve";

const TIP_PAD_IN_METERS = 0.014;

const DRIFT_WEIGHT = 0.000012;

const OPPOSE_STEPS_IN_DEGREES = [16, 8, 4, 2, 1];

const OPPOSE_ROUNDS = 6;

export const OPEN: Pose = {
  thumb: [45, 20, 20, 10, 5],
  index: [8, 4, 10, 6],
  middle: [10, 0, 12, 8],
  ring: [12, -3, 14, 8],
  pinky: [14, -8, 16, 10],
};

export const GRIP_POSES = {
  flat: {
    thumb: [40, 4, 0, 4, 0],
    index: [0, 3, 3, 2],
    middle: [0, 0, 2, 2],
    ring: [0, -2, 3, 2],
    pinky: [1, -6, 4, 2],
  },
  pinch: {
    thumb: [30, 40, 45, 18, 20],
    index: [38, -4, 48, 28],
    middle: [32, 0, 50, 25],
    ring: [42, 2, 62, 30],
    pinky: [50, 5, 68, 32],
  },
  tripod: {
    thumb: [26, 40, 48, 15, 18],
    index: [40, -6, 44, 25],
    middle: [44, 3, 46, 24],
    ring: [68, 3, 80, 40],
    pinky: [72, 6, 82, 40],
  },
  power: {
    thumb: [24, 46, 40, 20, 26],
    index: [62, -6, 80, 48],
    middle: [70, 0, 85, 50],
    ring: [74, 3, 85, 50],
    pinky: [76, 6, 82, 48],
  },
  wrap: {
    thumb: [44, 34, 34, 18, 22],
    index: [32, 9, 42, 28],
    middle: [36, 1, 46, 30],
    ring: [40, -7, 48, 30],
    pinky: [42, -15, 46, 28],
  },
  point: {
    thumb: [20, 32, 45, 38, 40],
    index: [4, -4, 6, 4],
    middle: [78, 0, 92, 55],
    ring: [80, 2, 94, 55],
    pinky: [80, 4, 92, 52],
  },
  hook: {
    thumb: [32, 14, 10, 12, 15],
    index: [14, -4, 92, 62],
    middle: [14, 0, 96, 64],
    ring: [16, 3, 94, 62],
    pinky: [20, 6, 88, 58],
  },
} satisfies Record<Grip, Pose>;

export function tipOf(skeleton: Skeleton, pose: Pose, finger: FingerName): Vector3 {
  const names = JOINT_NAMES[finger];

  return solveJoint(skeleton, pose, names[names.length - 1] ?? names[0]);
}

export type Opposition = {
  fingers: readonly FingerName[];
  gap?: number;
};

export function oppose(skeleton: Skeleton, pose: Pose, { fingers, gap }: Opposition): Pose {
  const target = fingers
    .map((finger) => tipOf(skeleton, pose, finger))
    .reduce((sum, tip) => sum.add(tip))
    .multiplyScalar(1 / fingers.length);
  const measure = (thumb: ThumbAngles): number => {
    const tip = tipOf(skeleton, { ...pose, thumb }, "thumb");
    const drift = thumb.reduce(
      (sum, angle, at) => sum + Math.abs(angle - (pose.thumb[at] ?? 0)),
      0,
    );

    return Math.abs(tip.distanceTo(target) - (gap ?? TIP_PAD_IN_METERS)) + drift * DRIFT_WEIGHT;
  };

  return clampPose({ ...pose, thumb: searchThumb(pose.thumb, measure) });
}

function searchThumb(start: ThumbAngles, measure: (thumb: ThumbAngles) => number): ThumbAngles {
  let best = start;

  for (const step of OPPOSE_STEPS_IN_DEGREES) {
    for (let round = 0; round < OPPOSE_ROUNDS; round += 1) {
      THUMB_LIMITS.forEach((_limit, joint) => {
        for (const direction of [-1, 1]) {
          const moved = limitThumb(
            best.map((angle, at) => (at === joint ? angle + direction * step : angle)),
          );

          best = measure(moved) < measure(best) ? moved : best;
        }
      });
    }
  }

  return best;
}

export function closeFrom(posture: Pose, closure: number): Pose {
  return blendPose(OPEN, posture, closure);
}
