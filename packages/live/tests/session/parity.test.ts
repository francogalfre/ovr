import { describe, expect, test } from "bun:test";

import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { buildGeminiLiveInteractionRequest } from "@ovr/gemini/services/interaction";
import { buildSessionConfiguration } from "@ovr/openai/services/configuration";

const TOOL: LiveToolDefinition = {
  name: "sketch",
  description: "Draw a thing",
  parameters: { type: "object", properties: { subject: { type: "string" } } },
};

const OPTIONS = {
  apiKey: "test-key",
  language: "es-AR",
  systemInstruction: "THE SOUL",
  backendInstruction: "THE SKILLS",
  tools: [TOOL],
};

describe("provider requests", () => {
  test("carry the same instructions and tool schema for Gemini and OpenAI", () => {
    const gemini = buildGeminiLiveInteractionRequest(OPTIONS);
    const openai = buildSessionConfiguration(OPTIONS);

    expect(gemini).toMatchObject({ system_instruction: "THE SOUL", tools: [TOOL] });
    expect(openai).toMatchObject({
      instructions: "THE SOUL",
      delegation: { responses: { instructions: "THE SKILLS", tools: [TOOL] } },
    });
  });
});
