import { describe, expect, test } from "bun:test";

import { correctRing } from "@/contour/correct";
import { buildTrimap } from "@/contour/trimap";
import type { Position, Probability, Rectangle } from "@/contour/schema";
import { paintPicture } from "@tests/contour/pictures";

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
