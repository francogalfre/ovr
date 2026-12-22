import { expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";

import { createRelocation } from "@/tracking/relocate";

import { createRingDrawing } from "@tests/overlay/fakes";

test("does not pay for a pointing request when the video has no frame", async () => {
  let requestCount = 0;
  const relocate = createRelocation({
    provider: "gemini",
    apiKey: "key",
    capture: () => Promise.resolve(new Blob(["frame"])),
    captureReference: () => null,
    findPoints: () => {
      requestCount += 1;

      return Promise.resolve({ found: [], missing: [] });
    },
    logger: NOOP_LOGGER,
  });

  expect(await relocate(createRingDrawing())).toBeNull();
  expect(requestCount).toBe(0);
});
