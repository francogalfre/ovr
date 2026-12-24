import { describe, expect, test } from "bun:test";

import { isDoubtfulOutline } from "@ovr/vision/contour/doubt";
import type { Mask, Position, Probability, Rectangle } from "@ovr/vision/contour/schema";

import { paintPicture } from "@ovr/vision/tests/contour/pictures";

const SIZE = 60;

const BOX: Rectangle = { left: 10, top: 10, right: 50, bottom: 50 };

function createMask(rectangle: Rectangle): Mask {
  const pixels = new Uint8Array(SIZE * SIZE).map((_value, pixel) => {
    const x = pixel % SIZE;
    const y = Math.floor(pixel / SIZE);
    const isInside =
      x >= rectangle.left && x < rectangle.right && y >= rectangle.top && y < rectangle.bottom;

    return isInside ? 1 : 0;
  });

  return { width: SIZE, height: SIZE, pixels };
}

function createPrior(rectangle: Rectangle): Probability {
  const mask = createMask(rectangle);

  return {
    width: SIZE,
    height: SIZE,
    values: Float32Array.from(mask.pixels, (pixel) => pixel),
  };
}

function ringAround(rectangle: Rectangle): Position[] {
  return [
    { x: rectangle.left, y: rectangle.top },
    { x: rectangle.right, y: rectangle.top },
    { x: rectangle.right, y: rectangle.bottom },
    { x: rectangle.left, y: rectangle.bottom },
  ];
}

describe("doubtful outlines", () => {
  test("flags a blob around a thin object that disagrees with the prior", () => {
    const image = paintPicture({
      width: SIZE,
      height: SIZE,
      patches: [{ left: 25, top: 10, right: 35, bottom: 50 }],
    });
    const blob = createMask(BOX);
    const prior = createPrior({ left: 25, top: 10, right: 35, bottom: 50 });

    expect(isDoubtfulOutline(image, ringAround(BOX), prior, blob)).toBe(true);
  });

  test("keeps an outline that follows real color edges", () => {
    const object = { left: 20, top: 20, right: 40, bottom: 40 };
    const image = paintPicture({ width: SIZE, height: SIZE, patches: [object] });
    const mask = createMask(object);
    const prior = createPrior(BOX);

    expect(isDoubtfulOutline(image, ringAround(object), prior, mask)).toBe(false);
  });
});
