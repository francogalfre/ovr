import type {
  GeminiEventContext,
  GeminiServerEventOf,
  TranscriptBuffer,
} from "@ovr/gemini/events/schema";

export function startTranscript(
  context: GeminiEventContext,
  event: GeminiServerEventOf<"output.transcript.start">,
): void {
  const source = event.source ?? "model";

  context.transcripts.set(event.transcript_id, { source, parts: [] });
  context.logger.info("gemini.transcript.start", {
    transcriptId: event.transcript_id,
    source,
  });

  if (source !== "user") {
    context.options.events.speakingStarted();
  }
}

export function appendTranscript(
  context: GeminiEventContext,
  event: GeminiServerEventOf<"output.transcript.delta">,
): void {
  if (event.transcription_type === "interim" || event.text === undefined) {
    return;
  }

  const transcript = context.transcripts.get(event.transcript_id);

  if (transcript === undefined) {
    return;
  }

  transcript.parts.push(event.text);
  context.options.events.transcript({
    source: transcript.source,
    text: transcript.parts.join(""),
  });
}

export function stopTranscript(
  context: GeminiEventContext,
  event: GeminiServerEventOf<"output.transcript.stop">,
): void {
  const transcript = context.transcripts.get(event.transcript_id);
  context.transcripts.delete(event.transcript_id);

  if (transcript !== undefined) {
    publishFinalTranscript(context, event.transcript_id, transcript);
  }
}

function publishFinalTranscript(
  context: GeminiEventContext,
  transcriptId: string,
  transcript: TranscriptBuffer,
): void {
  const { source } = transcript;
  const text = transcript.parts.join("");

  context.options.events.transcript({ source, text });
  context.logger.info("gemini.transcript.stop", {
    transcriptId,
    source,
    characterCount: text.length,
  });
  context.logger.diagnostic("gemini.transcript", { transcriptId, source, text });
}
