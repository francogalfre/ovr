import { describe, expect, test } from "bun:test";

import type { Position } from "@/contour/schema";
import { isDrawnOffEdges } from "@/contour/support";
import { paintPicture } from "@tests/contour/pictures";

const IMAGE = paintPicture({
  width: 100,
  height: 100,
  patches: [{ left: 30, top: 30, right: 70, bottom: 70 }],
});

function buildRing(left: number, right: number): Position[] {
  return [
    { x: left, y: 30 },
    { x: right, y: 30 },
    { x: right, y: 70 },
    { x: left, y: 70 },
  ];
}

describe("isDrawnOffEdges", () => {
  test("accepts an outline that follows the edges", () => {
    expect(isDrawnOffEdges(IMAGE, buildRing(30, 70))).toBe(false);
  });

  test("rejects an outline with a long side over a plain surface", () => {
    expect(isDrawnOffEdges(IMAGE, buildRing(30, 90))).toBe(true);
  });
});
