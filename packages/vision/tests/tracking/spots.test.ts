import { describe, expect, test } from "bun:test";

import type { OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import { createFigureDrawing } from "@ovr/drawing/tests/overlay/fakes";

import {
  DETAIL_PATCH_SPACING_RATIO,
  TRACKING_DETAIL_PATCH_SIZE_IN_PIXELS,
} from "@ovr/vision/tracking/limits";
import { pickDetailSpots } from "@ovr/vision/tracking/spots";

import { createFlatFrame, createTexturedFrame } from "@ovr/vision/tests/tracking/fakes";

const FRAME = createTexturedFrame({
  width: 160,
  height: 120,
  offsetX: 0,
  offsetY: 0,
  seed: 1,
});

const OUTLINE: OutlineDrawing = {
  id: "outline-1",
  kind: "outline",
  style: "normal",
  target: "mug",
  points: [
    { x: 250, y: 250 },
    { x: 750, y: 250 },
    { x: 750, y: 750 },
    { x: 250, y: 750 },
  ],
};

describe("pickDetailSpots", () => {
  test("picks textured spots inside the outline, spaced apart from the anchor", () => {
    const anchor = { x: 80, y: 60 };
    const spots = pickDetailSpots(OUTLINE, anchor, anchor, FRAME);
    const minimumSpacing = TRACKING_DETAIL_PATCH_SIZE_IN_PIXELS * DETAIL_PATCH_SPACING_RATIO;

    expect(spots.length).toBeGreaterThan(0);

    for (const spot of spots) {
      expect(spot.x).toBeGreaterThanOrEqual(40);
      expect(spot.x).toBeLessThanOrEqual(120);
      expect(spot.y).toBeGreaterThanOrEqual(30);
      expect(spot.y).toBeLessThanOrEqual(90);
      expect(Math.hypot(spot.x - anchor.x, spot.y - anchor.y)).toBeGreaterThanOrEqual(
        minimumSpacing,
      );
    }

    for (const [index, spot] of spots.entries()) {
      for (const other of spots.slice(index + 1)) {
        expect(Math.hypot(spot.x - other.x, spot.y - other.y)).toBeGreaterThanOrEqual(
          minimumSpacing,
        );
      }
    }
  });

  test("returns no spots on a flat frame, figure or diagram", () => {
    const anchor = { x: 80, y: 60 };

    expect(pickDetailSpots(OUTLINE, anchor, anchor, createFlatFrame(160, 120, 90))).toEqual([]);
    expect(pickDetailSpots(createFigureDrawing([]), anchor, anchor, FRAME)).toEqual([]);
  });
});
