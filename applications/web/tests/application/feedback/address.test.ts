import { describe, expect, test } from "bun:test";

import { buildFeedbackAddress } from "@/application/feedback/address";

describe("buildFeedbackAddress", () => {
  test("opens the public feedback form with only the provider and the app language", () => {
    const address = new URL(buildFeedbackAddress({ provider: "openai", language: "es-AR" }));

    expect(address.origin + address.pathname).toBe(
      "https://github.com/francogalfre/ovr/issues/new",
    );
    expect(Object.fromEntries(address.searchParams)).toEqual({
      template: "feedback.yml",
      provider: "OpenAI",
      language: "Spanish",
    });
  });

  test("names Gemini and English", () => {
    const address = new URL(buildFeedbackAddress({ provider: "gemini", language: "en-US" }));

    expect(address.searchParams.get("provider")).toBe("Gemini");
    expect(address.searchParams.get("language")).toBe("English");
  });
});
