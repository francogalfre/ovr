// Grasps that hold something: a handle in a fist, a spoon in three fingers, a round thing from above.
import { Vector3 } from "three";

import { createCylinder, fitPose } from "@ovr/drawing/hands/fit";
import { GRIP_POSES, closeFrom } from "@ovr/drawing/hands/grips";
import { plainGrasp } from "@ovr/drawing/hands/holds/plain";
import type { Grasp, GraspRequest } from "@ovr/drawing/hands/holds/schema";
import type { Pose } from "@ovr/drawing/hands/schema";
import { radialSign } from "@ovr/drawing/hands/skeleton";
import { solveJoint } from "@ovr/drawing/hands/solve";

const HANDLE_RADIUS_IN_METERS = 0.0165;

const HANDLE_HALF_LENGTH_IN_METERS = 0.05;

const KNIFE_HANDLE_RADIUS_IN_METERS = 0.012;

const opened = (pose: Pose): Pose => closeFrom(pose, 0.55);

export function buildScrewdriverGrasp({ skeleton }: GraspRequest): Grasp {
  const radial = new Vector3(radialSign(skeleton.side), 0, 0);
  const axis = radial
    .multiplyScalar(-0.92)
    .add(new Vector3(0, -0.38, 0))
    .normalize();
  const point = new Vector3(radialSign(skeleton.side) * 0.006, 0.068, -0.03);
  const surface = createCylinder(
    point,
    axis,
    HANDLE_RADIUS_IN_METERS,
    HANDLE_HALF_LENGTH_IN_METERS,
  );
  const fitted = fitPose(skeleton, { posture: GRIP_POSES.power, surface });
  const thumb = fitPose(skeleton, {
    posture: { ...fitted, thumb: [34, 48, 36, 22, 26] },
    surface,
  }).thumb;
  const pose = { ...fitted, thumb };

  return plainGrasp({ point, axis, pose, ready: opened(pose), tool: "screwdriver" });
}

export function buildSpoonGrasp({ skeleton }: GraspRequest): Grasp {
  const pose = GRIP_POSES.tripod;
  const point = solveJoint(skeleton, pose, "thumb-tip").lerp(
    solveJoint(skeleton, pose, "index-finger-tip"),
    0.5,
  );
  const toolAxis = solveJoint(skeleton, pose, "index-finger-phalanx-proximal")
    .sub(point)
    .normalize()
    .negate();

  return plainGrasp({ point, axis: toolAxis, pose, ready: opened(pose), tool: "spoon", toolAxis });
}

export function buildKnifeGrasp({ skeleton }: GraspRequest): Grasp {
  const radial = radialSign(skeleton.side);
  const across = new Vector3(radial, 0, 0);
  const point = new Vector3(radial * 0.004, 0.072, -0.026);
  const surface = createCylinder(
    point,
    across,
    KNIFE_HANDLE_RADIUS_IN_METERS,
    HANDLE_HALF_LENGTH_IN_METERS,
  );
  const fitted = fitPose(skeleton, {
    posture: { ...GRIP_POSES.power, thumb: [34, 40, 30, 14, 18] },
    surface,
  });
  const toolAxis = new Vector3(radial * 0.8, 0.6, 0).normalize();
  const edge = new Vector3(-radial * 0.6, 0.8, 0).normalize();

  return plainGrasp({
    point,
    axis: across,
    pose: fitted,
    ready: opened(fitted),
    tool: "knife",
    toolAxis,
    edge,
  });
}

export function buildHoldGrasp({ skeleton, radius }: GraspRequest): Grasp {
  const size = Math.min(0.045, Math.max(0.012, radius));
  const across = new Vector3(radialSign(skeleton.side), 0, 0);
  const point = new Vector3(radialSign(skeleton.side) * 0.004, 0.072, -0.012 - size);
  const pose = fitPose(skeleton, {
    posture: { ...GRIP_POSES.power, thumb: [40, 55, 35, 25, 30] },
    surface: createCylinder(point, across, size, 0.06),
  });

  return plainGrasp({ point, axis: across, pose, ready: closeFrom(pose, 0.55) });
}

export function buildWrapGrasp({ skeleton, radius }: GraspRequest): Grasp {
  const size = Math.min(0.05, Math.max(0.014, radius));
  const tightness = Math.min(1, Math.max(0, (0.045 - size) / 0.03));
  const posture: Pose = {
    thumb: [48 - 16 * tightness, 30 + 14 * tightness, 34 + 10 * tightness, 20, 24 + 10 * tightness],
    index: [30 + 20 * tightness, 10 - 6 * tightness, 46 + 8 * tightness, 30],
    middle: [34 + 20 * tightness, 1, 50 + 8 * tightness, 32],
    ring: [40 + 20 * tightness, -8 + 4 * tightness, 52 + 8 * tightness, 32],
    pinky: [46 + 22 * tightness, -16 + 9 * tightness, 50 + 8 * tightness, 30],
  };
  const fingers = solveJoint(skeleton, posture, "index-finger-tip")
    .add(solveJoint(skeleton, posture, "middle-finger-tip"))
    .add(solveJoint(skeleton, posture, "ring-finger-tip"))
    .divideScalar(3);
  const point = solveJoint(skeleton, posture, "thumb-tip").lerp(fingers, 0.5);

  return plainGrasp({
    point,
    axis: new Vector3(0, 0, 1),
    pose: posture,
    ready: closeFrom(posture, 0.5),
  });
}
