// What the hand does while it is on the thing: how far it has moved, turned or tilted at a moment.
import { Quaternion, Vector3 } from "three";

import type { HandAction, Movement } from "@ovr/contracts/hands/schema";

import type { Act, Moment } from "@ovr/drawing/hands/motion/schema";
import { PRESS_SECONDS, RETURN_SECONDS, STROKE_SECONDS } from "@ovr/drawing/hands/motion/timing";
import { readTurnSign, readWay } from "@ovr/drawing/hands/motion/way";
import type { Target } from "@ovr/drawing/hands/schema";
import { DEGREES, buildBasis, ease, smoothstep } from "@ovr/drawing/hands/vector";

const HALF_TURN_IN_RADIANS = 0.96;

const OPEN_ANGLE_IN_DEGREES = 100;

const PRESS_BACK_IN_METERS = 0.05;

const PRESS_HEIGHT_IN_METERS = 0.04;

const PRESS_CONTACT_SHARE = 0.36;

const TAP_SHARE = 0.34;

const SLIDE_STRETCH = 1.7;

const CUT_EDGE_IN_METERS = 0.014;

const CUT_DEPTH_SHARE = 0.85;

const CUT_DOWN_SHARE = 0.85;

const SMALLEST_OPENING_IN_METERS = 0.035;

export function restingAct(): Act {
  return { offset: new Vector3(), angle: 0, tilt: new Quaternion(), loose: 0, press: 0 };
}

function actTurning({ action, time }: Moment): Act {
  const sign = readTurnSign(action);
  const cycle = STROKE_SECONDS + RETURN_SECONDS;
  const stroke = Math.min(action.turns - 1, Math.floor(time / cycle));
  const local = time - stroke * cycle;
  const half = HALF_TURN_IN_RADIANS * (action.movement === "screw" ? 0.56 : 0.54);
  const isLast = stroke === action.turns - 1;

  if (local <= STROKE_SECONDS || isLast) {
    const swept = ease(local / STROKE_SECONDS);
    const first = stroke === 0 ? ease(time / 0.3) : 1;

    return { ...restingAct(), angle: sign * half * (2 * swept - 1) * first };
  }

  const back = (local - STROKE_SECONDS) / RETURN_SECONDS;
  const loose = smoothstep(0, 0.25, back) * (1 - smoothstep(0.75, 1, back));

  return { ...restingAct(), angle: sign * half * (1 - 2 * ease((back - 0.15) / 0.7)), loose };
}

function actScrewing(moment: Moment): Act {
  const { action, target, time } = moment;
  const cycle = STROKE_SECONDS + RETURN_SECONDS;
  const stroke = Math.min(action.turns - 1, Math.floor(time / cycle));
  const driven = stroke + ease((time - stroke * cycle) / STROKE_SECONDS);
  const sunk = 0.004 * readTurnSign(action) * driven;

  return { ...actTurning(moment), offset: target.axis.clone().multiplyScalar(sunk) };
}

function actPressing({ action, target, time }: Moment): Act {
  const local = (time % PRESS_SECONDS) / PRESS_SECONDS;
  const down = ease((local - 0.08) / 0.28) * (1 - ease((local - 0.5) / 0.28));
  const height = PRESS_HEIGHT_IN_METERS * action.distance * (1 - down) - 0.006 * down;
  const back = target.from
    .clone()
    .addScaledVector(target.axis, -target.from.dot(target.axis))
    .normalize();
  const offset = target.axis
    .clone()
    .multiplyScalar(height)
    .addScaledVector(back, PRESS_BACK_IN_METERS * (1 - down));

  return { ...restingAct(), offset, press: 1 - down };
}

// How far the ring of a tap has opened, from the moment the finger lands.
export function measureTap(time: number): number | null {
  const opened = ((time % PRESS_SECONDS) / PRESS_SECONDS - PRESS_CONTACT_SHARE) / TAP_SHARE;

  return opened >= 0 && opened <= 1 ? opened : null;
}

function actStirring({ action, target, time, total }: Moment): Act {
  const phase = (time / total) * action.turns * Math.PI * 2 * readTurnSign(action);
  const across = buildBasis(target.axis, new Vector3(1, 0, 0)).z;
  const side = new Vector3().crossVectors(target.axis, across);
  const reach = target.radius * 0.5;
  const offset = across
    .multiplyScalar(Math.cos(phase) * reach)
    .addScaledVector(side, Math.sin(phase) * reach);

  return { ...restingAct(), offset };
}

function actCutting({ action, target, time, total }: Moment): Act {
  const phase = (time / total) * action.turns * Math.PI * 2;
  const reach = Math.max(target.radius * 0.35, 0.02);
  const across = -Math.sign(target.from.x) * Math.sin(phase) * reach;
  const sunk = (1 + CUT_DEPTH_SHARE) * ease(time / (total * CUT_DOWN_SHARE));
  const height = CUT_EDGE_IN_METERS + target.halfHeight * (1 - sunk);

  return { ...restingAct(), offset: new Vector3(across, height, 0) };
}

function measureProgress({ time, total }: Moment): number {
  return ease((time - 0.15) / (total * 0.65));
}

export function measureTravel({ movement, distance }: HandAction, target: Target): number {
  const { radius, room } = target;
  const length = radius * 2 * distance;

  if (movement === "lift" || movement === "place") {
    return Math.max(length, 0.05);
  }

  return movement === "slide" ? Math.max(radius, Math.min(length * SLIDE_STRETCH, room)) : length;
}

function actCarrying(moment: Moment): Act {
  const { action, target } = moment;
  const progress = measureProgress(moment);
  const raised = action.movement === "lift" ? progress : 1 - progress;

  return { ...restingAct(), offset: new Vector3(0, raised * measureTravel(action, target), 0) };
}

function actOpening(moment: Moment): Act {
  const { action, target } = moment;
  const way = readWay(action).projectOnPlane(target.axis).normalize();
  const reach = action.direction === "up" || action.direction === "down" ? "halfHeight" : "radius";
  const half = Math.max(target[reach], SMALLEST_OPENING_IN_METERS);
  const angle = measureProgress(moment) * OPEN_ANGLE_IN_DEGREES * DEGREES;
  const offset = way
    .clone()
    .multiplyScalar(half - 2 * half * Math.cos(angle))
    .addScaledVector(target.axis, 2 * half * Math.sin(angle));
  const hinge = way.clone().negate().cross(target.axis).normalize();

  return { ...restingAct(), offset, tilt: new Quaternion().setFromAxisAngle(hinge, angle * 0.45) };
}

function actTravelling(moment: Moment): Act {
  const { action, target } = moment;
  const chosen = readWay(action);
  const isTowardViewer = action.movement === "pull" && chosen.dot(target.axis) > 0.9;
  const isAway = action.movement === "push" && chosen.dot(target.axis) < -0.5;
  const rise = isTowardViewer ? -0.45 : Number(isAway) * 0.45;
  const way = rise === 0 ? chosen : chosen.add(new Vector3(0, rise, 0)).normalize();
  const length = measureTravel(action, target);
  const isFromOutside =
    action.movement === "insert" || (action.movement === "push" && way.dot(target.axis) < -0.5);
  const back = isFromOutside ? length : Number(action.movement === "slide") * (length / 2);
  const start = way.clone().multiplyScalar(-back);
  const sunk = action.movement === "insert" ? 0.02 : 0;
  const travelled = measureProgress(moment) * (length + sunk);

  return { ...restingAct(), offset: start.addScaledVector(way, travelled) };
}

const ACTS = {
  turn: actTurning,
  screw: actScrewing,
  press: actPressing,
  stir: actStirring,
  cut: actCutting,
  lift: actCarrying,
  place: actCarrying,
  open: actOpening,
  insert: actTravelling,
  push: actTravelling,
  pull: actTravelling,
  slide: actTravelling,
  hold: restingAct,
} satisfies Record<Movement, (moment: Moment) => Act>;

export function actAt(moment: Moment): Act {
  return ACTS[moment.action.movement](moment);
}
