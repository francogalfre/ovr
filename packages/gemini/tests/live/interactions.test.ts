import { describe, expect, test } from "bun:test";

import {
  buildGeminiLiveInteractionRequest,
  parseGeminiLiveServerEvent,
  summarizeGeminiLiveServerEvent,
} from "@ovr/gemini/live/interactions";
import { OVERLAY_TOOL_DEFINITION } from "@ovr/contracts/overlay/definition";

const SYSTEM_INSTRUCTION = "Be a careful guide.";

describe("Gemini Live Interactions", () => {
  test("builds a private session with the user's tool and language", () => {
    const body = buildGeminiLiveInteractionRequest({
      apiKey: "user-key",
      language: "es-AR",
      systemInstruction: SYSTEM_INSTRUCTION,
      tools: [OVERLAY_TOOL_DEFINITION],
    });

    expect(body).toEqual({
      model: "gemini-live-1",
      store: false,
      system_instruction: SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: "minimal",
        speech_config: [{ voice: "Fola", language: "es-AR" }],
      },
      tools: [
        {
          type: "function",
          name: "overlay",
          description: OVERLAY_TOOL_DEFINITION.description,
          parameters: OVERLAY_TOOL_DEFINITION.parameters,
        },
      ],
    });
    expect(JSON.stringify(body)).not.toContain("user-key");
  });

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
