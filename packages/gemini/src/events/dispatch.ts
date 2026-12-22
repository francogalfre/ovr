import { publishFunctionCall } from "@ovr/gemini/events/call";
import type {
  GeminiEventContext,
  GeminiLiveServerEvent,
  GeminiSignalEventType,
} from "@ovr/gemini/events/schema";
import { publishUsage, readErrorEvent, readStatusUpdate } from "@ovr/gemini/events/status";
import { appendTranscript, startTranscript, stopTranscript } from "@ovr/gemini/events/transcript";

export function dispatchServerEvent(
  context: GeminiEventContext,
  event: GeminiLiveServerEvent,
): void {
  switch (event.event_type) {
    case "output.transcript.start":
      return startTranscript(context, event);
    case "output.transcript.delta":
      return appendTranscript(context, event);
    case "output.transcript.stop":
      return stopTranscript(context, event);
    case "function_call":
      return publishFunctionCall(context, event);
    case "interaction.status_update":
      return readStatusUpdate(context, event);
    case "usage_update":
      return publishUsage(context, event);
    case "error":
      return readErrorEvent(context, event);
    case "interaction.connected":
      return context.logger.info("gemini.interaction.connected");
    case "output.audio.stop":
      return context.logger.info("gemini.audio.stop");
    case "step.start":
    case "step.stop":
      return;
    default:
      return dispatchSignalEvent(context, event.event_type);
  }
}

function dispatchSignalEvent(context: GeminiEventContext, eventType: GeminiSignalEventType): void {
  const { options, logger } = context;

  switch (eventType) {
    case "output.audio.start":
      logger.info("gemini.audio.start");
      return options.events.speakingStarted();
    case "output.interrupted":
      logger.info("gemini.interrupted");
      return options.events.interrupted();
    case "interaction.requires_reconnection":
      logger.info("gemini.reconnect.requested");
      return options.reconnect();
    case "interaction.completed":
      logger.info("gemini.interaction.completed");
      return options.finishClosed();
    case "interaction.cancelled":
      logger.info("gemini.interaction.cancelled");
      return options.finishClosed();
  }
}
