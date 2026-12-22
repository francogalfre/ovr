import { describe, expect, test } from "bun:test";

import {
  parseGeminiLiveServerEvent,
  summarizeGeminiLiveServerEvent,
} from "@ovr/gemini/events/protocol";

describe("Gemini Live server events", () => {
  test("parses final model transcript events", () => {
    expect(
      parseGeminiLiveServerEvent(
        JSON.stringify({
          event_type: "output.transcript.delta",
          transcript_id: "transcript-1",
          transcription_type: "final",
          text: "Girá el tornillo.",
        }),
      ),
    ).toMatchObject({
      event_type: "output.transcript.delta",
      transcript_id: "transcript-1",
      text: "Girá el tornillo.",
    });
  });

  test("parses function calls and ignores malformed or unrelated events", () => {
    expect(
      parseGeminiLiveServerEvent(
        JSON.stringify({
          event_type: "function_call",
          call_id: "call-1",
          name: "overlay",
          arguments: { items: [] },
        }),
      ),
    ).toMatchObject({ event_type: "function_call", call_id: "call-1" });
    expect(parseGeminiLiveServerEvent("{")).toBeNull();
    expect(parseGeminiLiveServerEvent('{"event_type":"not-supported"}')).toBeNull();
  });

  test("summarizes unknown events without retaining their payload values", () => {
    const summary = summarizeGeminiLiveServerEvent(
      JSON.stringify({
        event_type: "step.delta",
        text: "private model text",
        data: "private base64 payload",
      }),
    );

    expect(summary).toMatchObject({
      validJson: true,
      eventType: "step.delta",
      fields: ["event_type", "text", "data"],
    });
    expect(JSON.stringify(summary)).not.toContain("private");
  });

  test("accepts the documented WebRTC connected event", () => {
    expect(parseGeminiLiveServerEvent('{"event_type":"interaction.connected"}')).toEqual({
      event_type: "interaction.connected",
    });
  });
});
