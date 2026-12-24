// Turns one action into where the hand is at any time of its loop. Pure: no rendering, no page.
import { Quaternion } from "three";
import type { Vector3 } from "three";

import type { HandAction, Movement } from "@ovr/contracts/hands/schema";

import { OPEN } from "@ovr/drawing/hands/grips";
import type { Grasp } from "@ovr/drawing/hands/holds/plain";
import { actAt, measureTap } from "@ovr/drawing/hands/motion/acts";
import type { Act } from "@ovr/drawing/hands/motion/acts";
import { limitForearm, orientHand } from "@ovr/drawing/hands/motion/orient";
import {
  APPROACH_SECONDS,
  CLOSE_SECONDS,
  FADE_SECONDS,
  measureActSeconds,
  RELEASE_SECONDS,
  REST_SECONDS,
  RETREAT_SECONDS,
} from "@ovr/drawing/hands/motion/timing";
import type { Target } from "@ovr/drawing/hands/place";
import { blendPose } from "@ovr/drawing/hands/pose";
import type { Pose } from "@ovr/drawing/hands/pose";
import { ease } from "@ovr/drawing/hands/vector";

const FOREARM_IN_METERS = 0.3;

const HOVER_IN_METERS = new Map<Movement, number>([
  ["stir", 0.08],
  ["screw", 0.08],
  ["cut", 0.05],
  ["hold", 0],
]);

const DEFAULT_HOVER_IN_METERS = 0.035;

export type HandState = {
  readonly position: Vector3;
  readonly rotation: Quaternion;
  readonly elbow: Vector3;
  readonly pose: Pose;
  readonly opacity: number;
  readonly lift: number;
  readonly tap: number | null;
};

export type Motion = {
  readonly seconds: number;
  readonly actStart: number;
  readonly actSeconds: number;
  at(time: number): HandState;
};

export type MotionRequest = {
  action: HandAction;
  grasp: Grasp;
  target: Target;
  atLeastSeconds: number;
};

type Plan = MotionRequest & {
  actSeconds: number;
  seconds: number;
  rotation: Quaternion;
  home: Vector3;
  elbow: Vector3;
  entry: Vector3;
};

export function buildMotion(request: MotionRequest): Motion {
  const plan = planMotion(request);

  return {
    seconds: plan.seconds,
    actStart: APPROACH_SECONDS + CLOSE_SECONDS,
    actSeconds: plan.actSeconds,
    at: (time) => readState(plan, ((time % plan.seconds) + plan.seconds) % plan.seconds),
  };
}

function planMotion(request: MotionRequest): Plan {
  const { action, grasp, target } = request;
  const actSeconds = Math.max(request.atLeastSeconds, measureActSeconds(action));
  const rotation = orientHand({ action, grasp, target });
  const home = grasp.contact.clone().applyQuaternion(rotation).negate();
  const across = target.from
    .clone()
    .addScaledVector(target.axis, -target.from.dot(target.axis))
    .normalize();
  const hover = HOVER_IN_METERS.get(action.movement) ?? DEFAULT_HOVER_IN_METERS;

  return {
    ...request,
    actSeconds,
    seconds:
      APPROACH_SECONDS +
      CLOSE_SECONDS +
      actSeconds +
      RELEASE_SECONDS +
      RETREAT_SECONDS +
      REST_SECONDS,
    rotation,
    home,
    elbow: home.clone().addScaledVector(limitForearm(target.from, rotation), FOREARM_IN_METERS),
    entry: across.multiplyScalar(0.085).addScaledVector(target.axis, hover),
  };
}

function readState(plan: Plan, time: number): HandState {
  const { action, target, actSeconds } = plan;
  const actStart = APPROACH_SECONDS + CLOSE_SECONDS;
  const releaseStart = actStart + actSeconds;
  const retreatStart = releaseStart + RELEASE_SECONDS;
  const end = retreatStart + RETREAT_SECONDS;
  const actTime = Math.min(actSeconds, Math.max(0, time - actStart));
  const act = actAt({ action, target, time: actTime, total: actSeconds });
  const away = Math.min(
    1,
    1 - ease(time / APPROACH_SECONDS) + ease((time - retreatStart) / RETREAT_SECONDS),
  );
  const released = ease((time - releaseStart) / RELEASE_SECONDS);
  const closed = action.movement === "place" ? 1 : ease((time - APPROACH_SECONDS) / CLOSE_SECONDS);
  const closing = closed * (1 - released);
  const opacity = Math.min(1, time / FADE_SECONDS) * Math.min(1, (end - time) / FADE_SECONDS);

  return {
    ...placeHand(plan, act, away),
    pose: blendPose(
      blendPose(OPEN, plan.grasp.ready, 0.85),
      plan.grasp.pose,
      closing * (1 - act.loose),
    ),
    opacity: Math.max(0, opacity),
    lift: Math.min(1, away + act.loose * 0.3 + (1 - closing) * 0.25 + act.press),
    tap:
      action.movement === "press" && time >= actStart && time < releaseStart
        ? measureTap(actTime)
        : null,
  };
}

function placeHand(
  plan: Plan,
  act: Act,
  away: number,
): Pick<HandState, "position" | "rotation" | "elbow"> {
  const { action, target, home, elbow, entry, rotation } = plan;
  const spin = new Quaternion().setFromAxisAngle(target.axis, act.angle);
  const swing = action.movement === "screw" ? 0.25 : 0.8;
  const lifted = action.movement === "screw" ? 0 : act.loose * 0.026;

  return {
    position: home
      .clone()
      .applyQuaternion(spin)
      .add(act.offset)
      .addScaledVector(entry, away)
      .addScaledVector(target.axis, lifted),
    rotation: spin.clone().multiply(act.tilt).multiply(rotation),
    elbow: elbow
      .clone()
      .applyQuaternion(new Quaternion().setFromAxisAngle(target.axis, act.angle * swing))
      .addScaledVector(act.offset, 0.55)
      .addScaledVector(entry, away * 0.8),
  };
}
