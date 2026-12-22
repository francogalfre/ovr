import { describe, expect, test } from "bun:test";

import { playFrameVideo } from "@ovr/gemini/video/playback";

import { createCapturedLogger } from "@tests/logger";

describe("playFrameVideo", () => {
  test("logs playback aborted by a quick camera toggle", async () => {
    const captured = createCapturedLogger();
    const failure = new DOMException("The play request was interrupted", "AbortError");

    playFrameVideo({ play: () => Promise.reject(failure) }, captured.logger);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(captured.findEvent("gemini.video.play.failed")).toMatchObject({
      level: "warn",
      fields: { errorName: "AbortError" },
    });
  });
});
