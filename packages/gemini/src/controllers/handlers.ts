import type { GeminiSessionRuntime } from "@ovr/gemini/controllers/schema";
import { finishClosed, finishWithError } from "@ovr/gemini/controllers/lifecycle";
import { reconnectSession } from "@ovr/gemini/controllers/reconnect";
import { createGeminiLiveEventHandler } from "@ovr/gemini/events/events";
import { sendEvent } from "@ovr/gemini/events/queue";
import { createGeminiToolResults } from "@ovr/gemini/tools/results";
import type { GeminiToolResults } from "@ovr/gemini/tools/schema";

const MALFORMED_TOOL_CALL_MESSAGE = "The tool call arguments do not match the tool schema";

export function createSessionToolResults(runtime: GeminiSessionRuntime): GeminiToolResults {
  return createGeminiToolResults({
    sendEvent: (event, queueWhenUnavailable) => sendEvent(runtime, event, queueWhenUnavailable),
    pendingToolNames: runtime.pendingToolNames,
    getIsClosed: () => runtime.isClosed,
    getIsClosing: () => runtime.isClosing,
    logger: runtime.logger,
  });
}

export function createSessionEventHandler(
  runtime: GeminiSessionRuntime,
  toolResults: GeminiToolResults,
): (data: string) => void {
  const handleServerEvent = createGeminiLiveEventHandler({
    events: runtime.events,
    logger: runtime.logger,
    pendingToolNames: runtime.pendingToolNames,
    isClosed: () => runtime.isClosed,
    isClosing: () => runtime.isClosing,
    reconnect: () => void reconnectSession(runtime, handleServerEvent),
    rejectToolCall: (malformedCall) =>
      toolResults.sendToolResult(malformedCall.callId, malformedCall.name, {
        error: MALFORMED_TOOL_CALL_MESSAGE,
      }),
    finishWithError: (message) => finishWithError(runtime, message),
    finishClosed: () => finishClosed(runtime),
  });

  return handleServerEvent;
}
