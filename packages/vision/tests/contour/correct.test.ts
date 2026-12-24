import { describe, expect, test } from "bun:test";

import type { Coordinates } from "@ovr/contracts/point/schema";

import { correctBox, correctRing } from "@ovr/vision/contour/correct";
import { buildWorkingView } from "@ovr/vision/contour/region";
import { buildTrimap } from "@ovr/vision/contour/trimap";
import type { Position, Probability, Rectangle, ViewRequest } from "@ovr/vision/contour/schema";

import { paintPicture } from "@ovr/vision/tests/contour/pictures";

const SIZE = 60;

const OBJECT: Rectangle = { left: 15, top: 15, right: 45, bottom: 45 };

const OBJECT_RING: Position[] = [
  { x: 15, y: 15 },
  { x: 45, y: 15 },
  { x: 45, y: 45 },
  { x: 15, y: 45 },
];

const WIDE_RING: Position[] = [
  { x: 5, y: 5 },
  { x: 55, y: 5 },
  { x: 55, y: 55 },
  { x: 5, y: 55 },
];

function createPrior(ring: readonly Position[]): Probability {
  const trimap = buildTrimap(ring, SIZE, SIZE, 0);
  const values = Float32Array.from(trimap, (mark) => (mark === 1 ? 1 : 0));

  return { width: SIZE, height: SIZE, values };
}

describe("correctRing", () => {
  test("never corrects without the model", () => {
    const image = paintPicture({ width: SIZE, height: SIZE, patches: [OBJECT] });

    expect(correctRing(image, WIDE_RING, null)).toBeNull();
  });

  test("keeps the ring when the cut does not beat it", () => {
    const image = paintPicture({ width: SIZE, height: SIZE, patches: [OBJECT] });

    expect(correctRing(image, OBJECT_RING, createPrior(OBJECT_RING))).toBeNull();
  });

  test("answers the better cut when it beats the ring by the margin", () => {
    const image = paintPicture({ width: SIZE, height: SIZE, patches: [OBJECT] });
    const ring = correctRing(image, WIDE_RING, createPrior(OBJECT_RING));

    expect(ring).not.toBeNull();
    expect(ring?.length).toBeGreaterThanOrEqual(8);
  });
});

describe("correctBox", () => {
  test("turns a doubtful box into an outline when it wins by the margin", () => {
    const request: ViewRequest = {
      imageWidth: 60,
      imageHeight: 60,
      target: { box: [150, 150, 850, 850], point: [500, 500] },
    };
    const view = buildWorkingView(request);

    if (view === null) {
      throw new Error("Expected a working view");
    }

    const image = paintPicture({
      width: view.width,
      height: view.height,
      patches: [{ left: 45, top: 45, right: 135, bottom: 135 }],
    });
    const objectRing: Position[] = [
      { x: 45, y: 45 },
      { x: 135, y: 45 },
      { x: 135, y: 135 },
      { x: 45, y: 135 },
    ];
    const trimap = buildTrimap(objectRing, view.width, view.height, 0);
    const prior: Probability = {
      width: view.width,
      height: view.height,
      values: Float32Array.from(trimap, (mark) => (mark === 1 ? 1 : 0)),
    };
    const seed: Coordinates[] = [
      [150, 150],
      [150, 850],
      [850, 850],
      [850, 150],
    ];
    const outline = correctBox(image, view, request, seed, prior);

    expect(outline).not.toBeNull();
    expect(correctBox(image, view, request, seed, null)).toBeNull();

    const vertical = (outline ?? []).map(([y]) => y);
    const horizontal = (outline ?? []).map(([, x]) => x);

    expect(Math.abs(Math.min(...vertical) - 250)).toBeLessThan(60);
    expect(Math.abs(Math.max(...vertical) - 750)).toBeLessThan(60);
    expect(Math.abs(Math.min(...horizontal) - 250)).toBeLessThan(60);
    expect(Math.abs(Math.max(...horizontal) - 750)).toBeLessThan(60);
  });
});
