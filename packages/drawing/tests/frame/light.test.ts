import { describe, expect, test } from "bun:test";

import { describeUnreadableFrame } from "@ovr/drawing/frame/light";

const FRAME_WIDTH_IN_PIXELS = 40;

const PIXEL_COUNT = FRAME_WIDTH_IN_PIXELS * FRAME_WIDTH_IN_PIXELS;

function createPatchedFrame(background: number, patch: number, patchPixelCount: number) {
  const pixels = Uint8Array.from({ length: PIXEL_COUNT }, (_, index) =>
    index < patchPixelCount ? patch : background,
  );

  return { width: FRAME_WIDTH_IN_PIXELS, height: FRAME_WIDTH_IN_PIXELS, pixels };
}

describe("describeUnreadableFrame", () => {
  test("accepts a white table with one small light part", () => {
    expect(describeUnreadableFrame(createPatchedFrame(235, 215, 20))).toBeNull();
  });

  test("accepts a night kitchen with one lit counter", () => {
    expect(describeUnreadableFrame(createPatchedFrame(6, 150, 100))).toBeNull();
  });

  test("refuses a dark frame with sensor noise", () => {
    expect(describeUnreadableFrame(createPatchedFrame(4, 22, 300))).toBe("the picture is too dark");
  });

  test("refuses a flat frame", () => {
    expect(describeUnreadableFrame(createPatchedFrame(128, 131, 300))).toBe("the picture is blank");
  });
});
