import type { Grasp, GraspParts, ToolName } from "@ovr/drawing/hands/holds/schema";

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
