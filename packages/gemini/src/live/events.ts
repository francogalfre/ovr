import type { LiveTranscript, LiveUsage } from "@ovr/contracts/live/contract";
import { GEMINI_AUDIO_MIME_TYPE_PREFIX } from "@ovr/gemini/live/limits";
import type {
  GeminiEvent,
  GeminiEventSink,
  GeminiFunctionCall,
  GeminiServerMessage,
  GeminiUsageMetadata,
} from "@ovr/gemini/live/schema";

function readUsage(usage: GeminiUsageMetadata): LiveUsage {
  const inputTokens = usage.promptTokenCount ?? 0;
  const outputTokens = usage.responseTokenCount ?? 0;
  const totalTokens = usage.totalTokenCount ?? inputTokens + outputTokens;

  return { inputTokens, outputTokens, totalTokens, activeSeconds: null };
}

function readTranscript(
  text: string | undefined,
  source: LiveTranscript["source"],
): LiveTranscript | null {
  if (text === undefined || text.length === 0) {
    return null;
  }

  return { source, text };
}

function readToolCall(call: GeminiFunctionCall): GeminiEvent {
  return {
    type: "toolCall",
    toolCall: {
      callId: call.id,
      name: call.name,
      arguments: call.args,
    },
  };
}

export function readGeminiEvents(message: GeminiServerMessage): GeminiEvent[] {
  const events: GeminiEvent[] = [];
  const content = message.serverContent;

  if (content?.interrupted === true) {
    events.push({ type: "interrupted" });
  }

  for (const part of content?.modelTurn?.parts ?? []) {
    const inlineData = part.inlineData;
    if (inlineData === undefined || inlineData.data.length === 0) {
      continue;
    }

    const isAudio = inlineData.mimeType?.startsWith(GEMINI_AUDIO_MIME_TYPE_PREFIX) ?? true;
    if (isAudio) {
      events.push({ type: "audio", data: inlineData.data });
    }
  }

  const inputTranscript = readTranscript(content?.inputTranscription?.text, "user");
  if (inputTranscript !== null) {
    events.push({ type: "transcript", transcript: inputTranscript });
  }

  const outputTranscript = readTranscript(content?.outputTranscription?.text, "model");
  if (outputTranscript !== null) {
    events.push({ type: "transcript", transcript: outputTranscript });
  }

  for (const call of message.toolCall?.functionCalls ?? []) {
    events.push(readToolCall(call));
  }

  if (message.toolCallCancellation !== undefined) {
    events.push({
      type: "toolCallCancellation",
      callIds: message.toolCallCancellation.ids,
    });
  }

  if (message.usageMetadata !== undefined) {
    events.push({ type: "usage", usage: readUsage(message.usageMetadata) });
  }

  return events;
}

export function dispatchGeminiEvent(event: GeminiEvent, sink: GeminiEventSink): void {
  switch (event.type) {
    case "audio":
      sink.audio(event.data);
      break;
    case "transcript":
      sink.transcript(event.transcript);
      break;
    case "toolCall":
      sink.toolCall(event.toolCall);
      break;
    case "toolCallCancellation":
      sink.toolCallCancellation(event.callIds);
      break;
    case "interrupted":
      sink.interrupted();
      break;
    case "usage":
      sink.usage(event.usage);
      break;
  }
}
