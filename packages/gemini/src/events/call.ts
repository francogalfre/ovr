import { readMalformedFunctionCall } from "@ovr/gemini/events/protocol";
import type { GeminiEventContext, GeminiServerEventOf } from "@ovr/gemini/events/schema";

export function publishFunctionCall(
  context: GeminiEventContext,
  event: GeminiServerEventOf<"function_call">,
): void {
  const callLogger = context.logger.child({ callId: event.call_id });
  const call = { callId: event.call_id, name: event.name };

  callLogger.info("gemini.function_call", call);
  callLogger.diagnostic("gemini.function_call.arguments", {
    ...call,
    arguments: event.arguments,
  });
  context.options.pendingToolNames.set(event.call_id, event.name);
  context.options.events.toolCall({ ...call, arguments: event.arguments });
}

export function rejectMalformedFunctionCall(context: GeminiEventContext, data: string): void {
  const { options } = context;
  const malformedCall = readMalformedFunctionCall(data);

  if (malformedCall === null || options.isClosed() || options.isClosing()) {
    return;
  }

  context.logger.child({ callId: malformedCall.callId }).warn("gemini.function_call.malformed", {
    callId: malformedCall.callId,
    name: malformedCall.name,
  });
  options.rejectToolCall(malformedCall);
}
