import type { LiveSessionListener, LiveToolCall } from "@ovr/contracts/live/contract";
import { NO_TASK_CONTEXT } from "@ovr/shared/guide/context";
import {
  CHECK_STEP_TOOL_NAME,
  NEXT_STEP_TOOL_NAME,
  START_TASK_TOOL_NAME,
} from "@ovr/shared/tools/task";
import { READ_PHOTO_TOOL_NAME } from "@ovr/shared/tools/photo";

import { classifyFailureMessage } from "@/session/failure";
import type { SessionListenerRequest } from "@/session/schema";

const TASK_TOOL_NAMES: ReadonlySet<string> = new Set([
  START_TASK_TOOL_NAME,
  NEXT_STEP_TOOL_NAME,
  CHECK_STEP_TOOL_NAME,
  READ_PHOTO_TOOL_NAME,
]);

export function createSessionListener(request: SessionListenerRequest): LiveSessionListener {
  const { dependencies, isCurrentSession } = request;

  function whenCurrent(run: () => void): void {
    if (isCurrentSession()) {
      run();
    }
  }

  return {
    transcript: (transcript) =>
      whenCurrent(() => {
        if (transcript.source === "model") {
          dependencies.showCaption(transcript.text);
          return;
        }

        dependencies.recordActivity();
      }),
    speakingStarted: () => whenCurrent(() => dependencies.dispatch("speakingStarted")),
    speakingStopped: () => whenCurrent(() => dependencies.dispatch("speakingStopped")),
    interrupted: () => whenCurrent(() => dependencies.dispatch("interrupted")),
    toolCall: (toolCall) =>
      whenCurrent(() => {
        dependencies.recordActivity();
        void replyToToolCall(toolCall, request);
      }),
    error: (error) => whenCurrent(() => request.fail(classifyFailureMessage(error.message))),
    closed: () => whenCurrent(request.end),
  };
}

async function replyToToolCall(
  toolCall: LiveToolCall,
  request: SessionListenerRequest,
): Promise<void> {
  const output = await request.dependencies.answerTool({
    toolCall,
    settings: request.settings,
    sessionId: request.sessionId,
    isCurrentSession: request.isCurrentSession,
  });

  if (request.isCurrentSession()) {
    request.liveSession.respondToTool(toolCall.callId, output);
    shareTaskContext(toolCall, request);
  }
}

function shareTaskContext(toolCall: LiveToolCall, request: SessionListenerRequest): void {
  if (!TASK_TOOL_NAMES.has(toolCall.name)) {
    return;
  }

  request.liveSession.setResumeContext(request.dependencies.readTaskContext() ?? NO_TASK_CONTEXT);
}
