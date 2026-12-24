// The faint arrow beside the hands, as points in the thing's frame: small turns read weakly alone.
import { Vector3 } from "three";

import type { HandAction } from "@ovr/contracts/hands/schema";

import { readTurnSign, readWay } from "@ovr/drawing/hands/motion/way";
import type { Target } from "@ovr/drawing/hands/place";
import { DEGREES } from "@ovr/drawing/hands/vector";

const ARC_SEGMENT_COUNT = 24;

const ARC_SWEEP_IN_DEGREES = 130;

export function buildCue(action: HandAction, target: Target): readonly Vector3[] | null {
  if (action.movement === "turn" || action.movement === "screw") {
    return buildArc(action, target);
  }

  if (action.movement === "pull" || action.movement === "push") {
    return buildShaft(action, target);
  }

  return null;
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

function buildShaft(action: HandAction, target: Target): Vector3[] {
  const chosen = readWay(action);
  const way = chosen.z === 0 ? chosen : new Vector3(0, -chosen.z, 0);
  const length = Math.max(target.radius * 1.2, 0.045);
  const beside =
    way.x === 0
      ? new Vector3(-Math.sign(target.from.x) * (target.radius + 0.018), 0, 0)
      : new Vector3(0, target.halfHeight + 0.022, 0);

  return [
    beside.clone().addScaledVector(way, -length / 2),
    beside.clone().addScaledVector(way, length / 2),
  ];
}
