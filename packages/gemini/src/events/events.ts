import { NOOP_LOGGER } from "@ovr/observability/logger";

import { rejectMalformedFunctionCall } from "@ovr/gemini/events/call";
import { dispatchServerEvent } from "@ovr/gemini/events/dispatch";
import {
  parseGeminiLiveServerEvent,
  summarizeGeminiLiveServerEvent,
} from "@ovr/gemini/events/protocol";
import type {
  GeminiEventContext,
  GeminiEventHandlerOptions,
  GeminiLiveServerEvent,
} from "@ovr/gemini/events/schema";

export function createGeminiLiveEventHandler(
  options: GeminiEventHandlerOptions,
): (data: string) => void {
  const context: GeminiEventContext = {
    options,
    logger: (options.logger ?? NOOP_LOGGER).withScope("gemini"),
    transcripts: new Map(),
  };

  return (data) => handleServerEvent(context, data);
}

function handleServerEvent(context: GeminiEventContext, data: string): void {
  const { options } = context;
  const event = parseGeminiLiveServerEvent(data);

  if (event === null) {
    context.logger.warn("gemini.event.unrecognized", summarizeGeminiLiveServerEvent(data));
    rejectMalformedFunctionCall(context, data);
    return;
  }

  if (options.isClosed() || (options.isClosing() && !isReadWhileClosing(event))) {
    return;
  }

  dispatchServerEvent(context, event);
}

function isReadWhileClosing(event: GeminiLiveServerEvent): boolean {
  return (
    event.event_type === "interaction.completed" ||
    event.event_type === "interaction.cancelled" ||
    event.event_type === "interaction.status_update" ||
    event.event_type === "error"
  );
}
