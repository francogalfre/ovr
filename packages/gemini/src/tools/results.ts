import { z } from "zod";

import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import type {
  GeminiToolResult,
  GeminiToolResults,
  GeminiToolResultsOptions,
} from "@ovr/gemini/tools/schema";

export function createGeminiToolResults(options: GeminiToolResultsOptions): GeminiToolResults {
  return {
    sendToolResult: (callId, name, output) => sendToolResult(options, { callId, name, output }),
    respondToTool: (callId, output) => respondToTool(options, callId, output),
    addContext: (text) => addContext(options, text),
  };
}

function sendToolResult(options: GeminiToolResultsOptions, toolResult: GeminiToolResult): boolean {
  const { callId, name, output } = toolResult;
  const isError = z.object({ error: z.string() }).safeParse(output).success;
  const callLogger = options.logger.child({ callId });
  const wasSent = options.sendEvent({
    event_type: "function_result",
    call_id: callId,
    name,
    is_error: isError,
    result: output,
  });

  if (!wasSent) {
    callLogger.warn("gemini.function_result.dropped", { callId, name, isError });
    return false;
  }

  callLogger.info("gemini.function_result.sent", { callId, name, isError });
  callLogger.diagnostic("gemini.function_result", { callId, name, result: output });

  return true;
}

function respondToTool(
  options: GeminiToolResultsOptions,
  callId: string,
  output: LiveToolOutput,
): void {
  const name = options.pendingToolNames.get(callId);
  const callLogger = options.logger.child({ callId });

  if (name === undefined) {
    callLogger.warn("gemini.function_result.unknown_call", { callId });
    return;
  }

  if (options.getIsClosed() || options.getIsClosing()) {
    callLogger.warn("gemini.function_result.ignored", { callId, name });
    return;
  }

  if (sendToolResult(options, { callId, name, output })) {
    options.pendingToolNames.delete(callId);
  }
}

function addContext(options: GeminiToolResultsOptions, text: string): void {
  if (options.getIsClosed() || options.getIsClosing()) {
    options.logger.warn("gemini.context.ignored", { length: text.length });
    return;
  }

  options.logger.info("gemini.context.added", { length: text.length });
  options.logger.diagnostic("gemini.context.text", { text });
  options.sendEvent({ event_type: "input", content: [{ type: "text", text }] });
}
