import { describe, expect, test } from "bun:test";

import {
  toFrameCoordinates,
  toFrameRing,
  toWorkingPosition,
  toWorkingRing,
} from "@ovr/vision/contour/frame";
import { buildWorkingView } from "@ovr/vision/contour/region";
import type { ViewRequest } from "@ovr/vision/contour/schema";

const REQUEST: ViewRequest = {
  imageWidth: 100,
  imageHeight: 100,
  target: { box: [300, 300, 700, 700], point: [500, 500] },
};

describe("frame coordinates", () => {
  test("maps a working point back to the frame and to working coordinates again", () => {
    const view = buildWorkingView(REQUEST);

    if (view === null) {
      throw new Error("Expected a working view");
    }

    const coordinates = toFrameCoordinates({ x: 96, y: 96 }, view, REQUEST);
    const back = toWorkingPosition(coordinates, view, REQUEST);

    expect(coordinates).toEqual([500, 500]);
    expect(back.x).toBeCloseTo(96, 0);
    expect(back.y).toBeCloseTo(96, 0);
  });

  test("maps rings in both directions", () => {
    const view = buildWorkingView(REQUEST);

    if (view === null) {
      throw new Error("Expected a working view");
    }

    const ring = [
      { x: 20, y: 30 },
      { x: 80, y: 30 },
      { x: 80, y: 90 },
    ];
    const coordinates = toFrameRing(ring, view, REQUEST);
    const working = toWorkingRing(coordinates, view, REQUEST);

    expect(coordinates).toHaveLength(ring.length);
    expect(working).toHaveLength(ring.length);
    expect(working[0]?.x).toBeCloseTo(ring[0]?.x ?? 0, 0);
    expect(working[0]?.y).toBeCloseTo(ring[0]?.y ?? 0, 0);
  });
});
