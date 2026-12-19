import { describe, expect, test } from "bun:test";

import { SOUL_INSTRUCTION } from "@/live/gemini/soul";
import {
  buildGeminiLiveInteractionRequest,
  parseGeminiLiveServerEvent,
} from "@/live/gemini/interactions";
import { OVERLAY_TOOL_DEFINITION } from "@/overlay/tool";

describe("Gemini Live Interactions", () => {
  test("builds a private session with the user's tool and language", () => {
    const body = buildGeminiLiveInteractionRequest({
      apiKey: "user-key",
      language: "es-AR",
      systemInstruction: SOUL_INSTRUCTION,
      tools: [OVERLAY_TOOL_DEFINITION],
    });

    expect(body).toMatchObject({
      model: "gemini-live-1",
      store: false,
      system_instruction: SOUL_INSTRUCTION,
      generation_config: {
        thinking_level: "low",
        speech_config: [{ voice: "Fola", language: "es-AR" }],
      },
      tools: [{ type: "function", name: "overlay" }],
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
});
