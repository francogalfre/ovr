import { describe, expect, test } from "bun:test";

import type { GrayFrame, TrackedPatch } from "@ovr/vision/tracking/schema";
import { cropSource, warpPatch } from "@ovr/vision/tracking/warp";

function createRampFrame(): GrayFrame {
  const width = 10;
  const height = 10;
  const pixels = Uint8Array.from({ length: width * height }, (_value, index) => index);

  return { width, height, pixels };
}

function createPatch(centerX: number, centerY: number): TrackedPatch {
  const frame = createRampFrame();

  return {
    center: { x: centerX, y: centerY },
    source: cropSource(frame, { x: centerX, y: centerY }, 2),
    template: { width: 2, height: 2, pixels: new Uint8Array(4) },
    warpedBy: { cosine: 1, sine: 0, x: 0, y: 0 },
  };
}

describe("cropSource", () => {
  test("copies a square crop clamped to the frame", () => {
    const frame = createRampFrame();
    const crop = cropSource(frame, { x: 5, y: 5 }, 2);

    expect(crop).toMatchObject({ left: 3, top: 3, width: 5, height: 5 });
    expect(crop.pixels[0]).toBe(33);
    expect(crop.pixels[4]).toBe(37);
    expect(crop.pixels.at(-1)).toBe(77);
  });

  test("clamps a crop near the frame edge", () => {
    const frame = createRampFrame();
    const crop = cropSource(frame, { x: 0, y: 0 }, 2);

    expect(crop).toMatchObject({ left: 0, top: 0, width: 5, height: 5 });
  });
});

describe("warpPatch", () => {
  test("keeps the same pixels under an identity pose", () => {
    const warped = warpPatch(createPatch(5, 5), { cosine: 1, sine: 0, x: 0, y: 0 });

    expect(Array.from(warped.pixels)).toEqual([44, 45, 54, 55]);
  });

  test("samples a scaled pose around the patch center", () => {
    const warped = warpPatch(createPatch(5, 5), { cosine: 2, sine: 0, x: 0, y: 0 });

    expect(Array.from(warped.pixels)).toEqual([50, 50, 55, 55]);
  });

  test("turns the sampled patch with the rotation", () => {
    const warped = warpPatch(createPatch(5, 5), { cosine: 0, sine: 1, x: 0, y: 0 });

    expect(Array.from(warped.pixels)).toEqual([64, 54, 65, 55]);
  });
});
