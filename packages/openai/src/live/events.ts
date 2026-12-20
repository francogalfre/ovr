import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger } from "@ovr/observability/schema";

import type { LiveTranscript, LiveUsage } from "@ovr/contracts/live/contract";
import type { LiveEvents } from "@ovr/contracts/live/schema";
import { parseOpenAIPayload, readNumber, readRecord, readString } from "@ovr/openai/live/protocol";
import type { OpenAIPayload } from "@ovr/openai/live/protocol";

export type OpenAIEventHandlerOptions = {
  events: LiveEvents;
  logger?: Logger;
  finishClosed: () => void;
  finishWithError: (message: string) => void;
};

type TranscriptBuffer = {
  source: LiveTranscript["source"];
  parts: string[];
};

function readUsage(payload: OpenAIPayload): LiveUsage {
  const usage = readRecord(payload, "usage") ?? payload;
  const inputTokens = readNumber(usage, "input_tokens") ?? readNumber(usage, "prompt_tokens") ?? 0;
  const outputTokens =
    readNumber(usage, "output_tokens") ?? readNumber(usage, "completion_tokens") ?? 0;
  const totalTokens =
    readNumber(usage, "total_tokens") ??
    readNumber(usage, "totalTokens") ??
    inputTokens + outputTokens;
  const activeSeconds = readNumber(usage, "active_seconds") ?? readNumber(usage, "activeSeconds");

  return { inputTokens, outputTokens, totalTokens, activeSeconds };
}

export function createOpenAIEventHandler(options: OpenAIEventHandlerOptions) {
  const logger = (options.logger ?? NOOP_LOGGER).withScope("openai");
  const transcripts = new Map<string, TranscriptBuffer>();

  function emitTranscript(source: LiveTranscript["source"], payload: OpenAIPayload): void {
    const delta = readString(payload, "delta") ?? readString(payload, "text");
    if (delta === null) {
      return;
    }

    const itemId = readString(payload, "item_id") ?? "default";
    const existing = transcripts.get(itemId);
    const buffer: TranscriptBuffer = existing ?? { source, parts: [] };
    buffer.parts.push(delta);
    transcripts.set(itemId, buffer);
    options.events.transcript({ source: buffer.source, text: buffer.parts.join("") });
  }

  function emitToolCall(payload: OpenAIPayload): void {
    const item = readRecord(payload, "item") ?? payload;
    const itemType = readString(item, "type");
    if (itemType !== null && itemType !== "function_call") {
      return;
    }

    const callId = readString(item, "call_id") ?? readString(item, "callId");
    const name = readString(item, "name");
    if (callId === null || name === null) {
      return;
    }

    const rawArguments = readString(item, "arguments");
    let argumentsObject: OpenAIPayload = {};
    if (rawArguments !== null && rawArguments.length > 0) {
      const parsed = parseOpenAIPayload(rawArguments);
      if (parsed === null) {
        options.events.error({ message: "OpenAI tool call arguments are malformed" });
        return;
      }
      argumentsObject = parsed;
    }

    logger.info("openai.function_call", { callId, name });
    options.events.toolCall({ callId, name, arguments: argumentsObject });
  }

  function handleResponseEvent(payload: OpenAIPayload): void {
    const type = readString(payload, "type");
    if (type === "response.output_item.done" || type === "response.function_call.done") {
      emitToolCall(payload);
      return;
    }
    if (type === "response.output_text.delta") {
      emitTranscript("model", payload);
      return;
    }
    if (type === "response.interrupted") {
      options.events.interrupted();
      options.events.speakingStopped();
    }
  }

  return function handleEvent(data: string): void {
    const payload = parseOpenAIPayload(data);
    if (payload === null) {
      logger.warn("openai.event.unrecognized", { characterCount: data.length });
      return;
    }

    const type = readString(payload, "type");
    if (type === null) {
      return;
    }

    switch (type) {
      case "session.output_transcript.delta":
        emitTranscript("model", payload);
        return;
      case "session.input_transcript.delta":
        emitTranscript("user", payload);
        return;
      case "session.interrupted":
      case "session.output_audio.interrupted":
      case "response.interrupted":
        options.events.interrupted();
        options.events.speakingStopped();
        return;
      case "session.output_audio.stop":
        options.events.speakingStopped();
        return;
      case "session.output_audio.start":
        options.events.audioStarted();
        options.events.speakingStarted();
        return;
      case "response.event": {
        const nested = readRecord(payload, "event");
        if (nested !== null) {
          handleResponseEvent(nested);
        }
        return;
      }
      case "session.closed": {
        const usage = readUsage(payload);
        options.events.usage(usage);
        options.finishClosed();
        return;
      }
      case "session.error": {
        const error = readRecord(payload, "error");
        const message =
          (error === null ? null : readString(error, "message")) ??
          readString(payload, "message") ??
          "OpenAI Live connection error";
        logger.error("openai.event.error", { message });
        options.finishWithError(message);
        return;
      }
    }
  };
}
