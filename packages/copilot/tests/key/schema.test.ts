import { describe, expect, test } from "bun:test";

import { GeminiApiKeySchema, OpenAIApiKeySchema, parseApiKey } from "@ovr/contracts/key/schema";

describe("provider API key schemas", () => {
  test("accepts a Gemini key and trims surrounding whitespace", () => {
    const parsedKey = GeminiApiKeySchema.safeParse("  AIzaSyExampleKey  ");
    expect(parsedKey.success).toBe(true);
    expect(parsedKey.success ? parsedKey.data : null).toBe("AIzaSyExampleKey");
  });

  test("accepts a Gemini authorization key", () => {
    const parsedKey = parseApiKey("gemini", "AQ.Ab8ExampleKey");

    expect(parsedKey.success).toBe(true);
  });

  test("accepts an OpenAI key with the sk- prefix", () => {
    const parsedKey = parseApiKey("openai", "sk-example-key");
    expect(parsedKey.success).toBe(true);
  });

  test("rejects empty, spaced, or wrong-prefix keys", () => {
    expect(GeminiApiKeySchema.safeParse("").success).toBe(false);
    expect(GeminiApiKeySchema.safeParse("AIza key").success).toBe(false);
    expect(GeminiApiKeySchema.safeParse("sk-not-gemini").success).toBe(false);
    expect(OpenAIApiKeySchema.safeParse("sk key").success).toBe(false);
    expect(OpenAIApiKeySchema.safeParse("AIza-not-openai").success).toBe(false);
  });
});
