import { CLEAR_TOOL_NAME } from "@ovr/shared/tools/clear";
import { DIAGRAM_TOOL_NAME } from "@ovr/shared/tools/diagram";
import { FIND_TOOL_NAME } from "@ovr/shared/tools/find";
import { OBJECT_TOOL_NAME } from "@ovr/shared/tools/object";
import { OVERLAY_TOOL_NAME } from "@ovr/shared/tools/overlay";
import { READ_PHOTO_TOOL_NAME } from "@ovr/shared/tools/photo";
import { SKETCH_TOOL_NAME } from "@ovr/shared/tools/sketch";
import {
  CHECK_STEP_TOOL_NAME,
  NEXT_STEP_TOOL_NAME,
  START_TASK_TOOL_NAME,
} from "@ovr/shared/tools/task";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { answerFindToolCall } from "@/find/tool";
import { answerOverlayToolCall } from "@/overlay/tool";
import { answerObjectToolCall } from "@/solid/tool";
import { answerCheckStepToolCall } from "@/tools/check";
import { answerClearToolCall } from "@/tools/clear";
import { answerDiagramToolCall } from "@/tools/diagram";
import { answerReadPhotoToolCall } from "@/tools/photo";
import type { ToolDependencies } from "@/tools/schema";
import { answerSketchToolCall } from "@/tools/sketch";
import { answerNextStepToolCall, answerStartTaskToolCall } from "@/tools/task";

const UNKNOWN_TOOL_MESSAGE =
  "Unknown tool. Use start_task, next_step, check_step, read_photo, overlay, find, sketch, diagram, object or clear.";

const SEARCH_ENDING_TOOL_NAMES: ReadonlySet<string> = new Set([
  OVERLAY_TOOL_NAME,
  SKETCH_TOOL_NAME,
  DIAGRAM_TOOL_NAME,
  OBJECT_TOOL_NAME,
  START_TASK_TOOL_NAME,
  NEXT_STEP_TOOL_NAME,
  READ_PHOTO_TOOL_NAME,
]);

const TOOL_FAILED_MESSAGE = "The tool failed. Tell the user or try once more.";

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
  if (SEARCH_ENDING_TOOL_NAMES.has(toolCall.name)) {
    dependencies.searchStore.supersede();
  }

  switch (toolCall.name) {
    case OVERLAY_TOOL_NAME:
      return answerOverlayToolCall(toolCall, dependencies);
    case FIND_TOOL_NAME:
      return answerFindToolCall(toolCall, dependencies);
    case SKETCH_TOOL_NAME:
      return answerSketchToolCall(toolCall, dependencies);
    case DIAGRAM_TOOL_NAME:
      return answerDiagramToolCall(toolCall, dependencies.drawingStore);
    case OBJECT_TOOL_NAME:
      return answerObjectToolCall(toolCall, dependencies);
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
    default:
      return { error: UNKNOWN_TOOL_MESSAGE };
  }
}
