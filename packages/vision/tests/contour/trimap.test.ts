import { describe, expect, test } from "bun:test";

import { buildTrimap, CERTAIN_INSIDE, CERTAIN_OUTSIDE, UNKNOWN } from "@ovr/vision/contour/trimap";
import type { Position } from "@ovr/vision/contour/schema";

const RING: Position[] = [
  { x: 10, y: 10 },
  { x: 20, y: 10 },
  { x: 20, y: 20 },
  { x: 10, y: 20 },
];

function readAt(trimap: Uint8Array, pixel: number): number {
  return trimap[pixel] ?? -1;
}

describe("buildTrimap", () => {
  test("marks inside, outside and the band around the ring", () => {
    const trimap = buildTrimap(RING, 40, 40, 0.06);
    const center = Math.floor(15) * 40 + 15;
    const outside = 5 * 40 + 5;
    const nearEdge = Math.floor(15) * 40 + 10;

    expect(readAt(trimap, center)).toBe(CERTAIN_INSIDE);
    expect(readAt(trimap, outside)).toBe(CERTAIN_OUTSIDE);
    expect(readAt(trimap, nearEdge)).toBe(UNKNOWN);
  });

  test("uses no unknown band when asked for none", () => {
    const trimap = buildTrimap(RING, 40, 40, 0);

    expect(readAt(trimap, Math.floor(15) * 40 + 11)).toBe(CERTAIN_INSIDE);
    expect(readAt(trimap, Math.floor(15) * 40 + 9)).toBe(CERTAIN_OUTSIDE);
    expect(Array.from(trimap).includes(UNKNOWN)).toBe(false);
  });

  test("keeps a minimum band of two pixels", () => {
    const small = buildTrimap(
      [
        { x: 10, y: 10 },
        { x: 14, y: 10 },
        { x: 14, y: 14 },
        { x: 10, y: 14 },
      ],
      30,
      30,
      0.06,
    );

    expect(readAt(small, Math.floor(12) * 30 + 10)).toBe(UNKNOWN);
  });
});
