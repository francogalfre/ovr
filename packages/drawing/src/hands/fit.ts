// Closes each finger only until it meets the thing, so a grip takes the size and posture of what it holds.
import type { Vector3 } from "three";

import { OPEN } from "@ovr/drawing/hands/grips";
import { blendPose } from "@ovr/drawing/hands/pose";
import type { Pose } from "@ovr/drawing/hands/pose";
import { FINGERS, JOINT_NAMES } from "@ovr/drawing/hands/skeleton";
import type { FingerName, Skeleton } from "@ovr/drawing/hands/skeleton";
import { solvePose } from "@ovr/drawing/hands/solve";

const FINGER_RADIUS_IN_METERS = 0.0085;

const STEPS = 40;

const SAMPLES_ALONG_BONE = [0, 0.25, 0.5, 0.75, 1];

export type Surface = (point: Vector3) => number;

export function createCylinder(
  center: Vector3,
  axis: Vector3,
  radius: number,
  halfLength: number,
): Surface {
  return (point) => {
    const offset = point.clone().sub(center);
    const along = offset.dot(axis);
    const radial = offset.addScaledVector(axis, -along).length() - radius;

    return Math.max(radial, Math.abs(along) - halfLength);
  };
}

export type Fitting = { posture: Pose; surface: Surface };

export function fitPose(skeleton: Skeleton, { posture, surface }: Fitting): Pose {
  const fitted = { ...posture };

  for (const finger of FINGERS) {
    const closed = fitFinger(skeleton, { posture, surface }, finger);

    Object.assign(fitted, { [finger]: closed[finger] });
  }

  return fitted;
}

function fitFinger(skeleton: Skeleton, { posture, surface }: Fitting, finger: FingerName): Pose {
  let reached = OPEN;

  for (let step = 0; step <= STEPS; step += 1) {
    const trial = blendPose(OPEN, posture, step / STEPS);

    if (measureClearance(skeleton, { posture: trial, surface }, finger) < 0) {
      break;
    }

    reached = trial;
  }

  return reached;
}

function measureClearance(
  skeleton: Skeleton,
  { posture, surface }: Fitting,
  finger: FingerName,
): number {
  const posed = solvePose(skeleton, posture);
  const joints = JOINT_NAMES[finger].slice(1).flatMap((name) => {
    const bone = posed.get(name);

    return bone === undefined ? [] : [bone.position];
  });
  let least = Number.POSITIVE_INFINITY;

  joints.slice(1).forEach((joint, index) => {
    for (const part of SAMPLES_ALONG_BONE) {
      const sample = joints[index]?.clone().lerp(joint, part);

      least = sample ? Math.min(least, surface(sample) - FINGER_RADIUS_IN_METERS) : least;
    }
  });

  return least;
}
