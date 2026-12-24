import type { Quaternion, Vector3 } from "three";

import type { HandAction } from "@ovr/contracts/hands/schema";

import type { Grasp } from "@ovr/drawing/hands/holds/schema";
import type { Pose, Target } from "@ovr/drawing/hands/schema";

export type Act = {
  offset: Vector3;
  angle: number;
  tilt: Quaternion;
  loose: number;
  press: number;
};

export type Moment = {
  action: HandAction;
  target: Target;
  time: number;
  total: number;
};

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

export type Plan = MotionRequest & {
  actSeconds: number;
  seconds: number;
  rotation: Quaternion;
  home: Vector3;
  elbow: Vector3;
  entry: Vector3;
};

export type Orientation = { action: HandAction; grasp: Grasp; target: Target };

export type Alignment = {
  hand: readonly [Vector3, Vector3];
  world: readonly [Vector3, Vector3];
};

export type Still = { time: number; opacity: number };
