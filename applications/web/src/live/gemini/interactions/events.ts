import type { LiveTranscript } from "@/live/contract";
import type { GeminiLiveServerEvent } from "@/live/gemini/interactions/protocol";
import { parseGeminiLiveServerEvent, readUsageUpdate } from "@/live/gemini/interactions/protocol";
import type { LiveEvents } from "@/live/schema";

type TranscriptBuffer = {
  source: LiveTranscript["source"];
  parts: string[];
};

type GeminiEventHandlerOptions = {
  events: LiveEvents;
  pendingToolNames: Map<string, string>;
  isClosed: () => boolean;
  isClosing: () => boolean;
  reconnect: () => void;
  finishWithError: (message: string) => void;
  finishClosed: () => void;
};

export function createGeminiLiveEventHandler(options: GeminiEventHandlerOptions) {
  const transcripts = new Map<string, TranscriptBuffer>();

  function readTranscriptEvent(event: GeminiLiveServerEvent): void {
    if (event.event_type === "output.transcript.start") {
      transcripts.set(event.transcript_id, {
        source: event.source ?? "model",
        parts: [],
      });
      if (event.source !== "user") {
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
      options.events.transcript({ source: transcript.source, text: transcript.parts.join("") });
    }
  }

  return function handleServerEvent(data: string): void {
    const event = parseGeminiLiveServerEvent(data);
    if (event === null || options.isClosed()) {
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
      case "output.audio.start":
        options.events.speakingStarted();
        return;
      case "output.audio.stop":
        return;
      case "output.interrupted":
        options.events.interrupted();
        return;
      case "function_call":
        options.pendingToolNames.set(event.call_id, event.name);
        options.events.toolCall({
          callId: event.call_id,
          name: event.name,
          arguments: event.arguments,
        });
        return;
      case "interaction.requires_reconnection":
        options.reconnect();
        return;
      case "interaction.status_update":
        if (event.status === "idle") {
          options.events.speakingStopped();
        } else if (event.status === "failed") {
          options.finishWithError("Gemini Live interaction failed");
        } else if (event.status === "completed" || event.status === "cancelled") {
          options.finishClosed();
        }
        return;
      case "interaction.completed":
      case "interaction.cancelled":
        options.finishClosed();
        return;
      case "usage_update":
        options.events.usage(readUsageUpdate(event));
        return;
      case "error":
        options.finishWithError(event.error?.message ?? "Gemini Live connection error");
        return;
    }
  };
}
