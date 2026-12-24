import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  REPORTED_MOVE_IN_PIXELS,
  REPORTED_MOVE_RADIUS_IN_PIXELS,
} from "@ovr/vision/tracking/limits";
import type { Pose } from "@ovr/vision/tracking/schema";

export const STILL_POSE: Pose = { cosine: 1, sine: 0, x: 0, y: 0 };

export function applyPose(pose: Pose, point: PixelPoint): PixelPoint {
  return {
    x: pose.cosine * point.x - pose.sine * point.y + pose.x,
    y: pose.sine * point.x + pose.cosine * point.y + pose.y,
  };
}

export function invertPose(pose: Pose): Pose {
  const squared = pose.cosine ** 2 + pose.sine ** 2;
  const cosine = pose.cosine / squared;
  const sine = -pose.sine / squared;
  const origin = applyPose({ cosine, sine, x: 0, y: 0 }, pose);

  return { cosine, sine, x: -origin.x, y: -origin.y };
}

export function measureScale(pose: Pose): number {
  return Math.hypot(pose.cosine, pose.sine);
}

export function measureTurn(pose: Pose): number {
  return Math.atan2(pose.sine, pose.cosine);
}

export function placePose(pose: Pose, from: PixelPoint, to: PixelPoint): Pose {
  const current = applyPose(pose, from);

  return { ...pose, x: pose.x + to.x - current.x, y: pose.y + to.y - current.y };
}

export function hasPoseMoved(before: Pose, after: Pose, around: PixelPoint): boolean {
  const reach = REPORTED_MOVE_RADIUS_IN_PIXELS;
  const probes = [
    { x: around.x - reach, y: around.y },
    around,
    { x: around.x, y: around.y + reach },
  ];

  return probes.some((probe) => {
    const first = applyPose(before, probe);
    const second = applyPose(after, probe);

    return Math.hypot(second.x - first.x, second.y - first.y) > REPORTED_MOVE_IN_PIXELS;
  });
}
