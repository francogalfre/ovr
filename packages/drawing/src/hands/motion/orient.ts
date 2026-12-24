// Lines up one direction of the hand with one of the thing, then turns about it so the arm comes
// from its side.
import { Vector3 } from "three";
import type { Quaternion } from "three";

import type { HandAction } from "@ovr/contracts/hands/schema";

import type { Grasp } from "@ovr/drawing/hands/holds/plain";
import type { Target } from "@ovr/drawing/hands/place";
import { radialSign } from "@ovr/drawing/hands/skeleton";
import { buildBasis, quaternionOf } from "@ovr/drawing/hands/vector";

export type Orientation = { action: HandAction; grasp: Grasp; target: Target };

type Alignment = {
  hand: readonly [Vector3, Vector3];
  world: readonly [Vector3, Vector3];
};

const WRIST_BEND_LIMIT_IN_RADIANS = 0.55;

const toElbow = (): Vector3 => new Vector3(0, -1, 0);

function align({ hand, world }: Alignment): Quaternion {
  return quaternionOf(buildBasis(world[0], world[1])).multiply(
    quaternionOf(buildBasis(hand[0], hand[1])).invert(),
  );
}

function readAcross({ axis, from }: Target): Vector3 {
  return from.clone().addScaledVector(axis, -from.dot(axis)).normalize();
}

function orientScrew({ grasp, target }: Orientation): Quaternion {
  const down = target.axis.clone().negate();
  const arm = new Vector3(target.from.x * 2, -0.75, 0.35);

  return align({ hand: [grasp.axis, toElbow()], world: [down, arm] });
}

function orientStir({ grasp, target }: Orientation): Quaternion {
  const toward = readAcross(target).negate();
  const tool = target.axis.clone().negate().addScaledVector(toward, 0.35).normalize();

  return align({ hand: [grasp.toolAxis, toElbow()], world: [tool, target.from] });
}

function orientCut({ grasp, target }: Orientation): Quaternion {
  const forward = new Vector3(-Math.sign(target.from.x), 0, 0);
  const into = new Vector3(0, -0.85, -0.5).addScaledVector(target.axis, -0.15).normalize();

  return align({ hand: [grasp.toolAxis, grasp.edge ?? grasp.axis], world: [forward, into] });
}

function orientHold({ action, target }: Orientation): Quaternion {
  const toward = readAcross(target).negate();
  const inward = toward
    .clone()
    .addScaledVector(new Vector3(0, 0, -1), 0.9)
    .addScaledVector(toward, -0.2);
  const finger = inward.addScaledVector(target.axis, -inward.dot(target.axis)).normalize();
  const radial = new Vector3(radialSign(action.hand), 0, 0);

  return align({ hand: [radial, new Vector3(0, 1, 0)], world: [target.axis, finger] });
}

function orientPoint({ target }: Orientation): Quaternion {
  const toward = readAcross(target).negate();
  const into = target.axis.clone().multiplyScalar(-0.62).addScaledVector(toward, 0.78).normalize();
  const back = target.axis.clone().add(new Vector3(0, 0.3, 0.3));

  return align({ hand: [new Vector3(0, 1, 0), new Vector3(0, 0, 1)], world: [into, back] });
}

function orientPinch({ action, grasp, target }: Orientation): Quaternion {
  const toward = readAcross(target).negate();
  const isOpening = action.movement === "open";
  const down = target.axis
    .clone()
    .multiplyScalar(isOpening ? -0.6 : -1)
    .addScaledVector(toward, isOpening ? 0.8 : 0.15)
    .normalize();
  const thumb = new Vector3(radialSign(action.hand), 0, 0);
  const side = new Vector3(action.hand === "right" ? -0.75 : 0.75, -0.35, 0.55);

  return align({ hand: [grasp.toolAxis, thumb], world: [down, side] });
}

function orientHook({ target }: Orientation): Quaternion {
  const arm = new Vector3(target.from.x * 0.5, -0.62, 0.78);

  return align({
    hand: [new Vector3(1, 0, 0), toElbow()],
    world: [new Vector3(-1, 0, 0), arm],
  });
}

function orientFromAbove({ target }: Orientation): Quaternion {
  const across = readAcross(target);
  const palm = target.axis
    .clone()
    .multiplyScalar(Math.cos(0.62))
    .addScaledVector(across, Math.sin(0.62))
    .normalize();

  return align({ hand: [new Vector3(0, 0, 1), toElbow()], world: [palm, across] });
}

export function orientHand(orientation: Orientation): Quaternion {
  const { movement, grip } = orientation.action;

  if (movement === "screw") {
    return orientScrew(orientation);
  }

  if (movement === "stir") {
    return orientStir(orientation);
  }

  if (movement === "cut") {
    return orientCut(orientation);
  }

  if (movement === "hold" || grip === "power") {
    return orientHold(orientation);
  }

  return orientByGrip(orientation);
}

function orientByGrip(orientation: Orientation): Quaternion {
  switch (orientation.action.grip) {
    case "point":
      return orientPoint(orientation);
    case "pinch":
    case "tripod":
      return orientPinch(orientation);
    case "hook":
      return orientHook(orientation);
    default:
      return orientFromAbove(orientation);
  }
}

// The forearm leaves toward its side of the picture, never bent past what a wrist allows.
export function limitForearm(from: Vector3, rotation: Quaternion): Vector3 {
  const straight = toElbow().applyQuaternion(rotation);
  const wanted = from.clone().normalize();
  const angle = straight.angleTo(wanted);

  if (angle <= WRIST_BEND_LIMIT_IN_RADIANS) {
    return wanted;
  }

  return straight
    .clone()
    .lerp(wanted, WRIST_BEND_LIMIT_IN_RADIANS / angle)
    .normalize();
}
