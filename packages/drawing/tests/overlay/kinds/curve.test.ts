import { describe, expect, test } from "bun:test";

import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { traceCurve } from "@ovr/drawing/overlay/kinds/curve";

import { createFakeDrawingSurface } from "@ovr/drawing/tests/overlay/fakes";

const SQUARE: readonly PixelPoint[] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];

function traceEnds(points: readonly PixelPoint[], isClosed: boolean): PixelPoint[] {
  const ends: PixelPoint[] = [];
  const surface = createFakeDrawingSurface();

  surface.moveTo = (x, y) => ends.push({ x, y });
  surface.lineTo = (x, y) => ends.push({ x, y });
  surface.quadraticCurveTo = (_controlX, _controlY, x, y) => ends.push({ x, y });

  traceCurve({ surface, points, isClosed });

  return ends;
}

describe("traceCurve", () => {
  test("closes a curve without a corner at the seam", () => {
    const ends = traceEnds(SQUARE, true);

    expect(ends).toHaveLength(SQUARE.length + 1);
    expect(ends[0]).toEqual({ x: 0, y: 50 });
    expect(ends.at(-1)).toEqual({ x: 0, y: 50 });
  });

  test("ignores a last point that repeats the first one", () => {
    const repeated = [...SQUARE, { x: 0, y: 0 }];

    expect(traceEnds(repeated, true)).toEqual(traceEnds(SQUARE, true));
  });

  test("starts and ends an open curve on its own points", () => {
    const ends = traceEnds(SQUARE, false);

    expect(ends[0]).toEqual({ x: 0, y: 0 });
    expect(ends.at(-1)).toEqual({ x: 0, y: 100 });
  });

  test("draws a straight line between two points", () => {
    expect(traceEnds(SQUARE.slice(0, 2), false)).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ]);
  });
});
