// The faint arrow beside the hands, as points in the thing's frame: small turns read weakly alone.
import { Vector3 } from "three";

import type { HandAction } from "@ovr/contracts/hands/schema";

import { measureTravel } from "@ovr/drawing/hands/motion/acts";
import { readTurnSign, readWay } from "@ovr/drawing/hands/motion/way";
import type { Cue, Target } from "@ovr/drawing/hands/schema";
import { DEGREES } from "@ovr/drawing/hands/vector";

const ARC_SEGMENT_COUNT = 24;

const ARC_SWEEP_IN_DEGREES = 130;

const SHORTEST_SHAFT_IN_METERS = 0.045;

export function buildCue(action: HandAction, target: Target): Cue | null {
  switch (action.movement) {
    case "turn":
    case "screw":
      return { points: buildArc(action, target), isTapered: false };
    case "push":
      return readWay(action).z < 0 ? buildInward(target) : buildShaft(action, target);
    case "pull":
    case "slide":
    case "lift":
    case "place":
      return buildShaft(action, target);
    default:
      return null;
  }
}

function buildArc(action: HandAction, target: Target): Vector3[] {
  const radius = Math.max(target.radius * 1.45, 0.022);
  const sign = readTurnSign(action);
  const start = 90 - sign * (ARC_SWEEP_IN_DEGREES / 2);
  const right = new Vector3(1, 0, 0);
  const far = new Vector3().crossVectors(target.axis, right);

  return Array.from({ length: ARC_SEGMENT_COUNT + 1 }, (_value, index) => {
    const angle = (start + sign * ARC_SWEEP_IN_DEGREES * (index / ARC_SEGMENT_COUNT)) * DEGREES;

    return right
      .clone()
      .multiplyScalar(Math.cos(angle) * radius)
      .addScaledVector(far, Math.sin(angle) * radius);
  });
}

// Into the thing, seen in perspective: wide where it is near, thin where it arrives.
function buildInward({ radius, halfHeight, from }: Target): Cue {
  const side = -Math.sign(from.x);
  const tip = new Vector3(side * radius * 0.85, -halfHeight - 0.008, 0);
  const tail = new Vector3(side * (radius + 0.04), -halfHeight - 0.07, 0);

  return { points: [tail, tip], isTapered: true };
}

function buildShaft(action: HandAction, target: Target): Cue {
  const chosen = action.movement === "lift" || action.movement === "place" ? null : readWay(action);
  const vertical = action.movement === "place" ? -1 : 1;
  const flat = chosen?.z === 0 ? chosen : new Vector3(0, chosen ? -chosen.z : vertical, 0);
  const length = Math.max(measureTravel(action, target), SHORTEST_SHAFT_IN_METERS);
  const beside =
    flat.x === 0
      ? new Vector3(-Math.sign(target.from.x) * (target.radius + 0.018), 0, 0)
      : new Vector3(0, target.halfHeight + 0.022, 0);
  const rise = action.movement === "place" ? length : 0;
  const centring = action.movement === "slide" ? -length / 2 : 0;
  const start = beside.add(new Vector3(0, rise, 0)).addScaledVector(flat, centring);

  return { points: [start, start.clone().addScaledVector(flat, length)], isTapered: false };
}
