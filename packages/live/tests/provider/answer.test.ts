import { describe, expect, test } from "bun:test";

import { requestGeminiAnswer } from "@ovr/gemini/services/answer";
import { selectAnswerService } from "@ovr/live/provider/answer";
import { requestOpenAIAnswer } from "@ovr/openai/services/answer";

describe("selectAnswerService", () => {
  test("returns the service of the selected provider", () => {
    expect(selectAnswerService("openai")).toBe(requestOpenAIAnswer);
    expect(selectAnswerService("gemini")).toBe(requestGeminiAnswer);
  });
});
