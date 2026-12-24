import { describe, expect, test } from "bun:test";

import { cleanMask } from "@ovr/vision/contour/clean";
import type { Mask, Rectangle } from "@ovr/vision/contour/schema";

const SIZE = 40;

function paintMask(patches: readonly Rectangle[]): Mask {
  const pixels = new Uint8Array(SIZE * SIZE).map((_value, pixel) => {
    const x = pixel % SIZE;
    const y = Math.floor(pixel / SIZE);

    return patches.some((p) => x >= p.left && x < p.right && y >= p.top && y < p.bottom) ? 1 : 0;
  });

  return { width: SIZE, height: SIZE, pixels };
}

const BODY: Rectangle = { left: 5, top: 5, right: 20, bottom: 20 };

describe("cleanMask", () => {
  test("removes a spur one pixel thin", () => {
    const spur = { left: 20, top: 10, right: 28, bottom: 11 };

    expect(cleanMask(paintMask([BODY, spur]))).toEqual(paintMask([BODY]));
  });

  test("fills a narrow bite", () => {
    const halves = [
      { left: 5, top: 5, right: 20, bottom: 11 },
      { left: 5, top: 14, right: 20, bottom: 20 },
      { left: 5, top: 11, right: 12, bottom: 14 },
    ];

    expect(cleanMask(paintMask(halves))).toEqual(paintMask([BODY]));
  });

  test("keeps a part three pixels thin", () => {
    const handle = { left: 20, top: 10, right: 28, bottom: 13 };

    expect(cleanMask(paintMask([BODY, handle]))).toEqual(paintMask([BODY, handle]));
  });
});
