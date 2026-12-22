import type { LiveSessionListener, LiveToolCall } from "@ovr/contracts/live/contract";

import { classifyFailureMessage } from "@/session/failure";
import type { SessionListenerRequest } from "@/session/schema";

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
  }
}
