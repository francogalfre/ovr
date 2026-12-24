import { describe, expect, test } from "bun:test";

import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import { hasViewMoved } from "@ovr/vision/contour/steady";

function frame(pixels: readonly number[], width = pixels.length): ReferenceFrame {
  return { width, height: 1, pixels: Uint8Array.from(pixels) };
}

describe("hasViewMoved", () => {
  test("is false for the same view and below the threshold", () => {
    expect(hasViewMoved(frame([100, 100, 100]), frame([100, 100, 100]))).toBe(false);
    expect(hasViewMoved(frame([100, 100, 100]), frame([101, 100, 100]))).toBe(false);
  });

  test("is true when the view changes enough", () => {
    expect(hasViewMoved(frame([100, 100, 100]), frame([120, 100, 100]))).toBe(true);
  });

  test("is true when the frames have different sizes", () => {
    expect(hasViewMoved(frame([100, 100], 2), frame([100, 100], 1))).toBe(true);
  });
});
