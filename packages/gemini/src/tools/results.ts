import { z } from "zod";

import type { Logger } from "@ovr/observability/schema";

import type { JsonObject, LiveToolOutput } from "@ovr/contracts/live/contract";

type GeminiToolResultsOptions = {
  sendEvent: (event: JsonObject, queueWhenUnavailable?: boolean) => boolean;
  pendingToolNames: Map<string, string>;
  getIsClosed: () => boolean;
  getIsClosing: () => boolean;
  logger: Logger;
};

export function createGeminiToolResults(options: GeminiToolResultsOptions) {
  function sendToolResult(callId: string, name: string, output: LiveToolOutput): boolean {
    const toolError = z.object({ error: z.string() }).safeParse(output);
    const isError = toolError.success;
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

  function respondToTool(callId: string, output: LiveToolOutput): void {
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

    if (sendToolResult(callId, name, output)) {
      options.pendingToolNames.delete(callId);
    }
  }

  function addContext(text: string): void {
    if (options.getIsClosed() || options.getIsClosing()) {
      options.logger.warn("gemini.context.ignored", { length: text.length });
      return;
    }

    options.logger.info("gemini.context.added", { length: text.length });
    options.logger.diagnostic("gemini.context.text", { text });

    options.sendEvent({
      event_type: "input",
      content: [{ type: "text", text }],
    });
  }

  return { sendToolResult, respondToTool, addContext };
}
