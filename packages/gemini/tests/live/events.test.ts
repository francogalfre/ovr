import { describe, expect, test } from "bun:test";

import { dispatchGeminiEvent, readGeminiEvents } from "@ovr/gemini/live/events";
import { GeminiServerMessageSchema } from "@ovr/gemini/live/schema";
import type { GeminiEventSink } from "@ovr/gemini/live/schema";

describe("Gemini message parsing and events", () => {
  test("reads audio, transcripts, tool calls, interruption and usage", () => {
    const message = GeminiServerMessageSchema.parse({
      serverContent: {
        modelTurn: {
          parts: [
            {
              inlineData: {
                data: "YXVkaW8=",
                mimeType: "audio/pcm;rate=24000",
              },
            },
            { text: "ignored" },
          ],
        },
        inputTranscription: { text: "Hola" },
        outputTranscription: { text: "Listo" },
        interrupted: true,
      },
      toolCall: {
        functionCalls: [
          {
            id: "call-1",
            name: "mark",
            args: { objects: ["tornillo"] },
          },
        ],
      },
      usageMetadata: {
        promptTokenCount: 20,
        responseTokenCount: 10,
        totalTokenCount: 30,
      },
    });

    expect(readGeminiEvents(message)).toEqual([
      { type: "interrupted" },
      { type: "audio", data: "YXVkaW8=" },
      { type: "transcript", transcript: { source: "user", text: "Hola" } },
      { type: "transcript", transcript: { source: "model", text: "Listo" } },
      {
        type: "toolCall",
        toolCall: {
          callId: "call-1",
          name: "mark",
          arguments: { objects: ["tornillo"] },
        },
      },
      {
        type: "usage",
        usage: {
          inputTokens: 20,
          outputTokens: 10,
          totalTokens: 30,
          activeSeconds: null,
        },
      },
    ]);
  });

  test("parses cancellation and ignores malformed tool calls", () => {
    const message = GeminiServerMessageSchema.parse({
      toolCallCancellation: { ids: ["call-1"] },
    });

    expect(readGeminiEvents(message)).toEqual([
      { type: "toolCallCancellation", callIds: ["call-1"] },
    ]);
    expect(GeminiServerMessageSchema.safeParse({ toolCall: { functionCalls: [{}] } }).success).toBe(
      false,
    );
  });

  test("dispatches parsed events to the sink", () => {
    const seen: string[] = [];
    const sink: GeminiEventSink = {
      audio(data) {
        seen.push(`audio:${data}`);
      },
      transcript(transcript) {
        seen.push(`transcript:${transcript.source}:${transcript.text}`);
      },
      toolCall(toolCall) {
        seen.push(`toolCall:${toolCall.callId}`);
      },
      toolCallCancellation(callIds) {
        seen.push(`cancel:${callIds.join(",")}`);
      },
      interrupted() {
        seen.push("interrupted");
      },
      usage(usage) {
        seen.push(`usage:${usage.totalTokens}`);
      },
    };

    const message = GeminiServerMessageSchema.parse({
      serverContent: {
        inputTranscription: { text: "Hola" },
        interrupted: true,
      },
      usageMetadata: { totalTokenCount: 7 },
    });

    for (const event of readGeminiEvents(message)) {
      dispatchGeminiEvent(event, sink);
    }

    expect(seen).toEqual(["interrupted", "transcript:user:Hola", "usage:7"]);
  });
});
