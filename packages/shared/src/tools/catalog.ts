import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { CLEAR_TOOL_DEFINITION } from "@ovr/shared/tools/clear";
import { DIAGRAM_TOOL_DEFINITION } from "@ovr/shared/tools/diagram";
import { OBJECT_TOOL_DEFINITION } from "@ovr/shared/tools/object";
import { OVERLAY_TOOL_DEFINITION } from "@ovr/shared/tools/overlay";
import { SKETCH_TOOL_DEFINITION } from "@ovr/shared/tools/sketch";

export const OVR_TOOL_DEFINITIONS: readonly LiveToolDefinition[] = [
  OVERLAY_TOOL_DEFINITION,
  SKETCH_TOOL_DEFINITION,
  DIAGRAM_TOOL_DEFINITION,
  OBJECT_TOOL_DEFINITION,
  CLEAR_TOOL_DEFINITION,
];
