import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import type { SessionRuntime } from "@ovr/openai/controllers/schema";
import { sendSessionEvent } from "@ovr/openai/controllers/send";
import { buildToolOutputEvent } from "@ovr/openai/tools/outputs";

export function respondToToolCall(
  runtime: SessionRuntime,
  callId: string,
  output: LiveToolOutput,
): void {
  const attempt = runtime.attempt;

  if (runtime.isClosing || attempt === null || !attempt.toolCalls.hasCall(callId)) {
    return;
  }

  sendSessionEvent(runtime, buildToolOutputEvent(callId, output));
  attempt.toolCalls.resolveCall(callId);
}
