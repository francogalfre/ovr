import { describe, expect, test } from "bun:test";

import type { LiveToolDefinition } from "@/live/contract";
import { buildGeminiConfig, buildGoogleGenAIOptions } from "@/live/gemini/client";

describe("Gemini client configuration", () => {
  test("passes the user key and pins v1beta", () => {
    expect(buildGoogleGenAIOptions("user-key")).toEqual({
      apiKey: "user-key",
      httpOptions: { apiVersion: "v1beta" },
    });
  });

  test("builds audio transcript config, system instruction and tools", () => {
    const parameters = {
      type: "object",
      properties: { object: { type: "string" } },
      required: ["object"],
    };
    const tools: LiveToolDefinition[] = [
      { name: "mark", description: "Marks an object", parameters },
    ];

    const config = buildGeminiConfig("SOUL", tools);

    expect(config.responseModalities?.map(String)).toEqual(["AUDIO"]);
    expect(config.inputAudioTranscription).toEqual({});
    expect(config.outputAudioTranscription).toEqual({});
    expect(config.systemInstruction).toEqual({ parts: [{ text: "SOUL" }] });
    expect(config.tools).toEqual([
      {
        functionDeclarations: [
          {
            name: "mark",
            description: "Marks an object",
            parametersJsonSchema: parameters,
          },
        ],
      },
    ]);
  });

  test("omits tools when the list is empty", () => {
    expect(buildGeminiConfig("SOUL", []).tools).toBeUndefined();
  });
});
