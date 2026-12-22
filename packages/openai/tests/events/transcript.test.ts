import { describe, expect, test } from "bun:test";

import { createTranscriptGrouper } from "@ovr/openai/events/transcript";

describe("createTranscriptGrouper", () => {
  test("starts a new caption after a long gap", () => {
    const group = createTranscriptGrouper();

    group({ source: "model", delta: "One", startInMilliseconds: 0, endInMilliseconds: 100 });
    const caption = group({
      source: "model",
      delta: "Two",
      startInMilliseconds: 5_000,
      endInMilliseconds: 5_100,
    });

    expect(caption).toEqual({ source: "model", text: "Two" });
  });
});
