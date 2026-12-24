import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { CLEAR_TOOL_DEFINITION } from "@ovr/shared/tools/clear";
import { DIAGRAM_TOOL_DEFINITION } from "@ovr/shared/tools/diagram";
import { FIND_TOOL_DEFINITION } from "@ovr/shared/tools/find";
import { HANDS_TOOL_DEFINITION } from "@ovr/shared/tools/hands";
import { OBJECT_TOOL_DEFINITION } from "@ovr/shared/tools/object";
import { OVERLAY_TOOL_DEFINITION } from "@ovr/shared/tools/overlay";
import { READ_PHOTO_TOOL_DEFINITION } from "@ovr/shared/tools/photo";
import { REMEMBER_TOOL_DEFINITION } from "@ovr/shared/tools/remember";
import { ROOM_TOOL_DEFINITION } from "@ovr/shared/tools/room";
import { SKETCH_TOOL_DEFINITION } from "@ovr/shared/tools/sketch";
import {
  CHECK_STEP_TOOL_DEFINITION,
  NEXT_STEP_TOOL_DEFINITION,
  START_TASK_TOOL_DEFINITION,
} from "@ovr/shared/tools/task";

export const OVR_TOOL_DEFINITIONS: readonly LiveToolDefinition[] = [
  OVERLAY_TOOL_DEFINITION,
  FIND_TOOL_DEFINITION,
  SKETCH_TOOL_DEFINITION,
  DIAGRAM_TOOL_DEFINITION,
  OBJECT_TOOL_DEFINITION,
  ROOM_TOOL_DEFINITION,
  HANDS_TOOL_DEFINITION,
  CLEAR_TOOL_DEFINITION,
  START_TASK_TOOL_DEFINITION,
  NEXT_STEP_TOOL_DEFINITION,
  CHECK_STEP_TOOL_DEFINITION,
  READ_PHOTO_TOOL_DEFINITION,
  REMEMBER_TOOL_DEFINITION,
];
