import type { Vector3 } from "three";

import type { HandAction } from "@ovr/contracts/hands/schema";

import type { Pose, Skeleton } from "@ovr/drawing/hands/schema";

export type ToolName = "screwdriver" | "spoon" | "peg" | "knife";

export type Grasp = {
  readonly point: Vector3;
  readonly contact: Vector3;
  readonly axis: Vector3;
  readonly pose: Pose;
  readonly ready: Pose;
  readonly tool: ToolName | null;
  readonly toolAxis: Vector3;
  readonly edge: Vector3 | null;
};

export type GraspRequest = {
  skeleton: Skeleton;
  action: HandAction;
  radius: number;
};

export type GraspParts = {
  point: Vector3;
  axis: Vector3;
  pose: Pose;
  ready?: Pose;
  tool?: ToolName | null;
  toolAxis?: Vector3;
  edge?: Vector3;
};
