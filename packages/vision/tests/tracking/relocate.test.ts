import { expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { createRelocation } from "@ovr/vision/tracking/relocate";

import { createNoiseFrame } from "@ovr/vision/tests/tracking/fakes";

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

test("brings a lost outline back as a box when the new answer has no contour", async () => {
  const relocate = createRelocation({
    provider: "gemini",
    apiKey: "key",
    capture: () => Promise.resolve(new Blob(["frame"])),
    captureReference: () => createNoiseFrame(0, 0),
    findPoints: ({ outlineLabels }) => {
      expect(outlineLabels).toEqual(["mug"]);

      return Promise.resolve({
        found: [{ label: "mug", point: [500, 500], box: [400, 300, 600, 700], confidence: 1 }],
      });
    },
    logger: NOOP_LOGGER,
  });

  const relocation = await relocate({
    id: "outline-1",
    kind: "outline",
    style: "normal",
    target: "mug",
    points: [
      { x: 1, y: 1 },
      { x: 9, y: 1 },
      { x: 9, y: 9 },
    ],
  });

  expect(relocation?.drawing).toEqual({
    id: "outline-1",
    kind: "box",
    style: "normal",
    target: "mug",
    box: { x: 300, y: 400, width: 400, height: 200 },
    canBecomeOutline: true,
  });
});

test("asks only for the target of a pointing arrow and moves its tip", async () => {
  const relocate = createRelocation({
    provider: "gemini",
    apiKey: "key",
    capture: () => Promise.resolve(new Blob(["frame"])),
    captureReference: () => createNoiseFrame(0, 0),
    findPoints: ({ labels }) => {
      expect(labels).toEqual(["key"]);

      return Promise.resolve({
        found: [{ label: "key", point: [500, 600], box: [480, 580, 520, 620], confidence: 1 }],
      });
    },
    logger: NOOP_LOGGER,
  });

  const relocation = await relocate({
    id: "arrow-1",
    kind: "arrow",
    style: "normal",
    target: "key",
    to: { x: 1, y: 1 },
  });

  expect(relocation?.drawing).toEqual({
    id: "arrow-1",
    kind: "arrow",
    style: "normal",
    target: "key",
    to: { x: 600, y: 500 },
    tipBox: { x: 580, y: 480, width: 40, height: 40 },
  });
});
