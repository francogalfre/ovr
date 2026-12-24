import type { Vector3 } from "three";

import type { HandAction } from "@ovr/contracts/hands/schema";

import type { Pose } from "@ovr/drawing/hands/pose";
import type { Skeleton } from "@ovr/drawing/hands/skeleton";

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

export const TOOL_REACH_IN_METERS = {
  screwdriver: 0.141,
  spoon: 0.125,
  peg: 0.065,
  knife: 0.11,
} satisfies Record<ToolName, number>;

export function plainGrasp(parts: GraspParts): Grasp {
  const tool = parts.tool ?? null;
  const toolAxis = parts.toolAxis ?? parts.axis;
  const reach = tool === null ? 0 : TOOL_REACH_IN_METERS[tool];

  return {
    point: parts.point,
    contact: parts.point.clone().addScaledVector(toolAxis, reach),
    axis: parts.axis,
    pose: parts.pose,
    ready: parts.ready ?? parts.pose,
    tool,
    toolAxis,
    edge: parts.edge ?? null,
  };
}
