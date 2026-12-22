import { describe, expect, test } from "bun:test";

import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { buildGeminiLiveInteractionRequest } from "@ovr/gemini/services/interaction";

const SYSTEM_INSTRUCTION = "Be a careful guide.";
const TOOL_DEFINITION: LiveToolDefinition = {
  name: "overlay",
  description: "Draw marks.",
  parameters: { type: "object" },
};

describe("Gemini Live Interactions", () => {
  test("builds a private session with the user's tool and language", () => {
    const body = buildGeminiLiveInteractionRequest({
      apiKey: "user-key",
      language: "es-AR",
      systemInstruction: SYSTEM_INSTRUCTION,
      tools: [TOOL_DEFINITION],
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
          description: TOOL_DEFINITION.description,
          parameters: TOOL_DEFINITION.parameters,
        },
      ],
    });
    expect(JSON.stringify(body)).not.toContain("user-key");
  });
});
