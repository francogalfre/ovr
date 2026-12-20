import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger } from "@ovr/observability/schema";

import type { LiveTranscript } from "@ovr/contracts/live/contract";
import type { GeminiLiveServerEvent } from "@ovr/gemini/live/interactions/protocol";
import type { GeminiMalformedFunctionCall } from "@ovr/gemini/live/interactions/protocol";
import {
  parseGeminiLiveServerEvent,
  readMalformedFunctionCall,
  readUsageUpdate,
  summarizeGeminiLiveServerEvent,
} from "@ovr/gemini/live/interactions/protocol";
import type { LiveEvents } from "@ovr/contracts/live/schema";

type TranscriptBuffer = {
  source: LiveTranscript["source"];
  parts: string[];
};

type GeminiEventHandlerOptions = {
  events: LiveEvents;
  logger?: Logger;
  pendingToolNames: Map<string, string>;
  isClosed: () => boolean;
  isClosing: () => boolean;
  reconnect: () => void;
  rejectToolCall: (malformedCall: GeminiMalformedFunctionCall) => void;
  finishWithError: (message: string) => void;
  finishClosed: () => void;
};

export function createGeminiLiveEventHandler(options: GeminiEventHandlerOptions) {
  const transcripts = new Map<string, TranscriptBuffer>();
  const logger = (options.logger ?? NOOP_LOGGER).withScope("gemini");

  function readTranscriptEvent(event: GeminiLiveServerEvent): void {
    if (event.event_type === "output.transcript.start") {
      const source = event.source ?? "model";

      transcripts.set(event.transcript_id, {
        source,
        parts: [],
      });
      logger.info("gemini.transcript.start", {
        transcriptId: event.transcript_id,
        source,
      });
      if (source !== "user") {
        options.events.speakingStarted();
      }
      return;
    }

    if (event.event_type === "output.transcript.delta") {
      if (event.transcription_type === "interim" || event.text === undefined) {
        return;
      }

      const transcript = transcripts.get(event.transcript_id);
      if (transcript === undefined) {
        return;
      }

      transcript.parts.push(event.text);
      options.events.transcript({ source: transcript.source, text: transcript.parts.join("") });
      return;
    }

    if (event.event_type !== "output.transcript.stop") {
      return;
    }

    const transcript = transcripts.get(event.transcript_id);
    transcripts.delete(event.transcript_id);
    if (transcript !== undefined) {
      const text = transcript.parts.join("");

      options.events.transcript({ source: transcript.source, text });
      logger.info("gemini.transcript.stop", {
        transcriptId: event.transcript_id,
        source: transcript.source,
        characterCount: text.length,
      });
      logger.diagnostic("gemini.transcript", {
        transcriptId: event.transcript_id,
        source: transcript.source,
        text,
      });
    }
  }

  function rejectMalformedFunctionCall(data: string): void {
    const malformedCall = readMalformedFunctionCall(data);
    if (malformedCall === null || options.isClosed() || options.isClosing()) {
      return;
    }

    logger.child({ callId: malformedCall.callId }).warn("gemini.function_call.malformed", {
      callId: malformedCall.callId,
      name: malformedCall.name,
    });
    options.rejectToolCall(malformedCall);
  }

  return function handleServerEvent(data: string): void {
    const event = parseGeminiLiveServerEvent(data);
    if (event === null) {
      logger.warn("gemini.event.unrecognized", summarizeGeminiLiveServerEvent(data));
      rejectMalformedFunctionCall(data);
      return;
    }

    if (options.isClosed()) {
      return;
    }

    if (
      options.isClosing() &&
      event.event_type !== "interaction.completed" &&
      event.event_type !== "interaction.cancelled" &&
      event.event_type !== "interaction.status_update" &&
      event.event_type !== "error"
    ) {
      return;
    }

    if (
      event.event_type === "output.transcript.start" ||
      event.event_type === "output.transcript.delta" ||
      event.event_type === "output.transcript.stop"
    ) {
      readTranscriptEvent(event);
      return;
    }

    switch (event.event_type) {
      case "interaction.connected":
        logger.info("gemini.interaction.connected");
        return;
      case "output.audio.start":
        logger.info("gemini.audio.start");
        options.events.speakingStarted();
        return;
      case "output.audio.stop":
        logger.info("gemini.audio.stop");
        return;
      case "output.interrupted":
        logger.info("gemini.interrupted");
        options.events.interrupted();
        return;
      case "function_call": {
        const callLogger = logger.child({ callId: event.call_id });

        callLogger.info("gemini.function_call", {
          callId: event.call_id,
          name: event.name,
        });
        callLogger.diagnostic("gemini.function_call.arguments", {
          callId: event.call_id,
          name: event.name,
          arguments: event.arguments,
        });
        options.pendingToolNames.set(event.call_id, event.name);
        options.events.toolCall({
          callId: event.call_id,
          name: event.name,
          arguments: event.arguments,
        });
        return;
      }
      case "interaction.requires_reconnection":
        logger.info("gemini.reconnect.requested");
        options.reconnect();
        return;
      case "interaction.status_update":
        logger.info("gemini.status", { status: event.status });
        if (event.status === "idle") {
          options.events.speakingStopped();
        } else if (event.status === "failed") {
          options.finishWithError("Gemini Live interaction failed");
        } else if (event.status === "completed" || event.status === "cancelled") {
          options.finishClosed();
        }
        return;
      case "interaction.completed":
        logger.info("gemini.interaction.completed");
        options.finishClosed();
        return;
      case "interaction.cancelled":
        logger.info("gemini.interaction.cancelled");
        options.finishClosed();
        return;
      case "usage_update": {
        const usage = readUsageUpdate(event);

        logger.info("gemini.usage", {
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          totalTokens: usage.totalTokens,
        });
        options.events.usage(usage);
        return;
      }
      case "error": {
        const message = event.error?.message ?? "Gemini Live connection error";

        logger.error("gemini.event.error", { message });
        options.finishWithError(message);
        return;
      }
    }
  };
}
