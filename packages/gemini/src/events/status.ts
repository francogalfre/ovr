import { readUsageUpdate } from "@ovr/gemini/events/protocol";
import type { GeminiEventContext, GeminiServerEventOf } from "@ovr/gemini/events/schema";

export function readStatusUpdate(
  context: GeminiEventContext,
  event: GeminiServerEventOf<"interaction.status_update">,
): void {
  const { options } = context;

  context.logger.info("gemini.status", { status: event.status });

  if (event.status === "idle") {
    options.events.speakingStopped();
  } else if (event.status === "failed") {
    options.finishWithError("Gemini Live interaction failed");
  } else if (event.status === "completed" || event.status === "cancelled") {
    options.finishClosed();
  }
}

export function publishUsage(
  context: GeminiEventContext,
  event: GeminiServerEventOf<"usage_update">,
): void {
  const usage = readUsageUpdate(event);

  context.logger.info("gemini.usage", {
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    totalTokens: usage.totalTokens,
  });
  context.options.events.usage(usage);
}

export function readErrorEvent(
  context: GeminiEventContext,
  event: GeminiServerEventOf<"error">,
): void {
  const { code, message: detail = "Gemini Live connection error" } = event.error ?? {};
  const message = code === undefined ? detail : `${detail} (${code})`;

  context.logger.error("gemini.event.error", { message });
  context.options.finishWithError(message);
}
