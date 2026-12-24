// Where, in the hand's own space, each grip meets the thing: a point, the axis that must line up with
// the thing, and the finger angles closed onto its size.
import { Vector3 } from "three";

import type { HandAction } from "@ovr/contracts/hands/schema";

import { GRIP_POSES, closeFrom, oppose, tipOf } from "@ovr/drawing/hands/grips";
import {
  buildHoldGrasp,
  buildKnifeGrasp,
  buildScrewdriverGrasp,
  buildSpoonGrasp,
  buildWrapGrasp,
} from "@ovr/drawing/hands/holds/held";
import { plainGrasp } from "@ovr/drawing/hands/holds/plain";
import type { Grasp, GraspRequest } from "@ovr/drawing/hands/holds/schema";
import type { Pose } from "@ovr/drawing/hands/schema";
import { radialSign } from "@ovr/drawing/hands/skeleton";
import { solveJoint } from "@ovr/drawing/hands/solve";

export function buildGrasp(request: GraspRequest): Grasp {
  const { action } = request;

  if (action.movement === "screw") {
    return buildScrewdriverGrasp(request);
  }

  if (action.movement === "stir") {
    return buildSpoonGrasp(request);
  }

  if (action.movement === "cut") {
    return buildKnifeGrasp(request);
  }

  return buildBareGrasp(request);
}

function buildBareGrasp(request: GraspRequest): Grasp {
  switch (request.action.grip) {
    case "point":
      return buildPointGrasp(request);
    case "flat":
      return buildFlatGrasp(request);
    case "pinch":
    case "tripod":
      return buildPinchGrasp(request, request.action);
    case "hook":
      return buildHookGrasp(request);
    case "power":
      return buildHoldGrasp(request);
    case "wrap":
      return buildWrapGrasp(request);
  }
}

function buildPointGrasp({ skeleton }: GraspRequest): Grasp {
  const tip = solveJoint(skeleton, GRIP_POSES.point, "index-finger-tip").add(
    new Vector3(0, 0.004, -0.005),
  );

  return plainGrasp({ point: tip, axis: new Vector3(0, 1, 0), pose: GRIP_POSES.point });
}

function buildFlatGrasp({ skeleton }: GraspRequest): Grasp {
  const point = solveJoint(skeleton, GRIP_POSES.flat, "middle-finger-phalanx-intermediate").add(
    new Vector3(0, 0, -0.009),
  );

  return plainGrasp({ point, axis: new Vector3(0, 0, -1), pose: GRIP_POSES.flat });
}

function buildPinchGrasp({ skeleton, radius }: GraspRequest, action: HandAction): Grasp {
  const fingers = action.grip === "pinch" ? (["index"] as const) : (["index", "middle"] as const);
  const gap = Math.min(0.045, Math.max(0.012, radius * 2 + 0.008));
  const base = GRIP_POSES[action.grip];
  const loose: Pose = { ...base, index: [34, 2, 40, 22] };
  const pose = oppose(skeleton, radius > 0.012 ? loose : base, { fingers, gap });
  const tips = fingers
    .map((finger) => tipOf(skeleton, pose, finger))
    .reduce((sum, tip) => sum.add(tip))
    .divideScalar(fingers.length);
  const point = tipOf(skeleton, pose, "thumb").lerp(tips, 0.5);
  const ready = oppose(
    skeleton,
    { ...pose, index: [24, 2, 30, 16] },
    { fingers, gap: gap + 0.028 },
  );
  const tool = action.movement === "insert" ? "peg" : null;
  const toolAxis = new Vector3(0, 0.25, -1).normalize();

  return plainGrasp({ point, axis: new Vector3(0, 0, -1), pose, ready, tool, toolAxis });
}

function buildHookGrasp({ skeleton }: GraspRequest): Grasp {
  const pose = GRIP_POSES.hook;
  const point = solveJoint(skeleton, pose, "middle-finger-phalanx-intermediate")
    .lerp(solveJoint(skeleton, pose, "middle-finger-tip"), 0.45)
    .add(new Vector3(0, 0.004, 0.012));
  const axis = new Vector3(radialSign(skeleton.side), 0, 0);

  return plainGrasp({ point, axis, pose, ready: closeFrom(pose, 0.6) });
}
