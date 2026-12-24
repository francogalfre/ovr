import type { z } from "zod";

import { CLEAR_TOOL_NAME } from "@ovr/shared/tools/clear";
import { DIAGRAM_TOOL_NAME } from "@ovr/shared/tools/diagram";
import { FIND_TOOL_NAME } from "@ovr/shared/tools/find";
import { HANDS_TOOL_NAME } from "@ovr/shared/tools/hands";
import { OBJECT_TOOL_NAME } from "@ovr/shared/tools/object";
import { OVERLAY_TOOL_NAME } from "@ovr/shared/tools/overlay";
import { READ_PHOTO_TOOL_NAME } from "@ovr/shared/tools/photo";
import { REMEMBER_TOOL_NAME } from "@ovr/shared/tools/remember";
import { ROOM_TOOL_NAME } from "@ovr/shared/tools/room";
import { SKETCH_TOOL_NAME } from "@ovr/shared/tools/sketch";
import {
  CHECK_STEP_TOOL_NAME,
  NEXT_STEP_TOOL_NAME,
  START_TASK_TOOL_NAME,
} from "@ovr/shared/tools/task";
import { DiagramArgumentsSchema } from "@ovr/contracts/diagram/schema";
import { StartTaskArgumentsSchema } from "@ovr/contracts/guide/task";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { ObjectArgumentsSchema } from "@ovr/contracts/object/schema";
import { OverlayArgumentsSchema } from "@ovr/contracts/overlay/schema";
import { SketchArgumentsSchema } from "@ovr/contracts/sketch/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";
import { answerFindToolCall } from "@ovr/copilot/find/tool";
import { answerCheckStepToolCall } from "@ovr/copilot/tools/check";
import { answerClearToolCall } from "@ovr/copilot/tools/clear";
import { answerDiagramToolCall } from "@ovr/copilot/tools/diagram";
import { OVERLAY_ANSWER_WITHIN_IN_MILLISECONDS } from "@ovr/copilot/tools/limits";
import { loadOverlayTool } from "@ovr/copilot/tools/marking";
import { answerReadPhotoToolCall, ReadPhotoArgumentsSchema } from "@ovr/copilot/tools/photo";
import { answerRememberToolCall } from "@ovr/copilot/tools/remember";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { answerSketchToolCall } from "@ovr/copilot/tools/sketch";
import {
  answerNextStepToolCall,
  answerStartTaskToolCall,
  NextStepArgumentsSchema,
} from "@ovr/copilot/tools/task";

const UNKNOWN_TOOL_MESSAGE =
  "Unknown tool. Use start_task, next_step, check_step, read_photo, overlay, find, sketch, diagram, object, hands, room, clear or remember.";

const SEARCH_ENDING_ARGUMENTS: ReadonlyMap<string, z.ZodType> = new Map<string, z.ZodType>([
  [OVERLAY_TOOL_NAME, OverlayArgumentsSchema],
  [SKETCH_TOOL_NAME, SketchArgumentsSchema],
  [DIAGRAM_TOOL_NAME, DiagramArgumentsSchema],
  [OBJECT_TOOL_NAME, ObjectArgumentsSchema],
  [START_TASK_TOOL_NAME, StartTaskArgumentsSchema],
  [NEXT_STEP_TOOL_NAME, NextStepArgumentsSchema],
  [READ_PHOTO_TOOL_NAME, ReadPhotoArgumentsSchema],
]);

const TOOL_FAILED_MESSAGE = "The tool failed. Tell the user or try once more.";

void loadOverlayTool();

export async function answerToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  try {
    return await routeToolCall(toolCall, dependencies);
  } catch {
    const logger = (dependencies.logger ?? NOOP_LOGGER).withScope("tools");

    logger.warn("tool.failed", { callId: toolCall.callId, name: toolCall.name });

    return { error: TOOL_FAILED_MESSAGE };
  }
}

async function routeToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const endingArguments = SEARCH_ENDING_ARGUMENTS.get(toolCall.name);

  if (endingArguments?.safeParse(toolCall.arguments).success) {
    dependencies.searchStore.supersede();
  }

  switch (toolCall.name) {
    case OVERLAY_TOOL_NAME:
      return (await loadOverlayTool()).answerOverlayToolCall(toolCall, {
        ...dependencies,
        answerWithinInMilliseconds: OVERLAY_ANSWER_WITHIN_IN_MILLISECONDS,
      });
    case FIND_TOOL_NAME:
      return answerFindToolCall(toolCall, dependencies);
    case SKETCH_TOOL_NAME:
      return answerSketchToolCall(toolCall, dependencies);
    case DIAGRAM_TOOL_NAME:
      return answerDiagramToolCall(toolCall, dependencies.drawingStore);
    case OBJECT_TOOL_NAME:
      return dependencies.answerObject(toolCall, dependencies);
    case HANDS_TOOL_NAME:
      dependencies.searchStore.supersede();

      return (await import("@ovr/drawing/hands/tool")).answerHandsToolCall(toolCall, dependencies);
    case ROOM_TOOL_NAME:
      return dependencies.answerRoom(toolCall, dependencies);
    case CLEAR_TOOL_NAME:
      dependencies.solidStore.markCleared();
      dependencies.searchStore.cancel();

      return answerClearToolCall(dependencies.drawingStore);
    case START_TASK_TOOL_NAME:
      return answerStartTaskToolCall(toolCall, dependencies);
    case NEXT_STEP_TOOL_NAME:
      return answerNextStepToolCall(toolCall, dependencies);
    case CHECK_STEP_TOOL_NAME:
      return answerCheckStepToolCall(toolCall, dependencies);
    case READ_PHOTO_TOOL_NAME:
      return answerReadPhotoToolCall(toolCall, dependencies);
    case REMEMBER_TOOL_NAME:
      return answerRememberToolCall(toolCall, dependencies);
    default:
      return { error: UNKNOWN_TOOL_MESSAGE };
  }
}
