import { describe, expect, test } from "bun:test";

import { buildTrimap } from "@ovr/vision/contour/trimap";
import { scoreRing } from "@ovr/vision/contour/score";
import type { Position, Probability, Rectangle } from "@ovr/vision/contour/schema";

import { paintPicture } from "@ovr/vision/tests/contour/pictures";

const SIZE = 40;

const OBJECT: Rectangle = { left: 10, top: 10, right: 30, bottom: 30 };

const OUTER_RING: Position[] = [
  { x: 10, y: 10 },
  { x: 30, y: 10 },
  { x: 30, y: 30 },
  { x: 10, y: 30 },
];

const INNER_RING: Position[] = [
  { x: 18, y: 18 },
  { x: 22, y: 18 },
  { x: 22, y: 22 },
  { x: 18, y: 22 },
];

function createPrior(ring: readonly Position[]): Probability {
  const trimap = buildTrimap(ring, SIZE, SIZE, 0);
  const values = Float32Array.from(trimap, (mark) => (mark === 1 ? 1 : 0));

  return { width: SIZE, height: SIZE, values };
}

function createEmptyPrior(): Probability {
  return { width: SIZE, height: SIZE, values: new Float32Array(SIZE * SIZE) };
}

describe("scoreRing", () => {
  test("gives a high score to a ring on the object edge and none inside flat color", () => {
    const image = paintPicture({ width: SIZE, height: SIZE, patches: [OBJECT] });

    expect(scoreRing(image, OUTER_RING, null)).toBeGreaterThan(0.9);
    expect(scoreRing(image, INNER_RING, null)).toBe(0);
  });

  test("averages the edge share with agreement to the model", () => {
    const image = paintPicture({ width: SIZE, height: SIZE, patches: [OBJECT] });
    const matching = scoreRing(image, OUTER_RING, createPrior(OUTER_RING));
    const opposite = scoreRing(image, OUTER_RING, createEmptyPrior());
    const flat = scoreRing(image, OUTER_RING, null);

    expect(matching).toBeGreaterThan(flat);
    expect(flat).toBeGreaterThan(opposite);
    expect(opposite).toBeCloseTo(flat / 2, 5);
  });
});
