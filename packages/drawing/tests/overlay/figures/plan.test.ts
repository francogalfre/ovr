import { describe, expect, test } from "bun:test";

import { renderDrawingEntries } from "@ovr/drawing/overlay/render";
import type { DrawingRenderRequest, ProjectionRequest } from "@ovr/drawing/overlay/schema";
import { handleOverlayToolCall } from "@ovr/drawing/overlay/tool";

import {
  createFakeDrawingSurface,
  createFakePath,
  TEST_PALETTE,
} from "@ovr/drawing/tests/overlay/fakes";
import { createHarness, pointFound } from "@ovr/drawing/tests/overlay/harness";

const projection: ProjectionRequest = {
  videoSize: { width: 1920, height: 1080 },
  canvasSize: { width: 800, height: 600 },
  isMirrored: false,
};

describe("freeform drawing plan", () => {
  test("draws a smiley, ingredient labels and a ring in one call", async () => {
    const harness = createHarness({
      found: [
        pointFound("the tomato", 200, 200),
        pointFound("the onion", 500, 500),
        pointFound("the pasta", 800, 600),
      ],
    });

    const output = await handleOverlayToolCall(
      {
        callId: "call-20",
        name: "overlay",
        arguments: {
          items: [
            { kind: "ring", target: "the tomato" },
            { kind: "label", target: "the onion", text: "onion" },
            { kind: "label", target: "the pasta", text: "pasta" },
          ],
          ["shapes"]: [
            {
              kind: "smiley",
              at: { x: 500, y: 500 },
              size: 140,
              color: "white",
              width: "medium",
            },
            {
              kind: "text",
              at: { x: 500, y: 800 },
              text: "dinner",
              textSize: "large",
              color: "yellow",
            },
          ],
        },
      },
      harness.dependencies,
    );

    expect(output).toEqual({
      drawn: ["call-20-ring-1", "call-20-label-2", "call-20-label-3", "call-20-figure-4"],
      missing: [],
    });
    expect(harness.pointRequests).toHaveLength(1);
    expect(harness.pointRequests[0]?.labels).toEqual(["the tomato", "the onion", "the pasta"]);

    const surface = createFakeDrawingSurface();
    const request: DrawingRenderRequest = {
      surface,
      projection,
      palette: TEST_PALETTE,
      createPath: createFakePath,
      nowInMilliseconds: 1000,
      prefersReducedMotion: true,
    };

    renderDrawingEntries(harness.drawingStore.getDrawings(), request);

    expect(surface.operations).toContain("arc");
    expect(surface.texts.map((text) => text.text)).toContain("onion");
    expect(surface.texts.map((text) => text.text)).toContain("pasta");
    expect(surface.texts.map((text) => text.text)).toContain("dinner");
    expect(surface.fills.length).toBeGreaterThanOrEqual(4);
  });

  test("draws freeform figures without capturing the camera or pointing", async () => {
    const harness = createHarness();

    const output = await handleOverlayToolCall(
      {
        callId: "call-21",
        name: "overlay",
        arguments: {
          ["shapes"]: [
            {
              kind: "circle",
              center: { x: 500, y: 500 },
              radius: 120,
              color: "white",
              width: "medium",
            },
          ],
        },
      },
      harness.dependencies,
    );

    expect(output).toEqual({ drawn: ["call-21-figure-1"], missing: [] });
    expect(harness.capturedWidths).toEqual([]);
    expect(harness.pointRequests).toEqual([]);
  });
});
