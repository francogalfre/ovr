import { describe, expect, test } from "bun:test";

import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { smoothContour } from "@ovr/drawing/overlay/smooth";

const ZIGZAG_SQUARE: PixelPoint[] = Array.from({ length: 40 }, (_, index) => {
  const side = Math.floor(index / 10);
  const along = (index % 10) * 20;
  const wiggle = index % 2 === 0 ? 2 : -2;
  const sides = [
    { x: 100 + along, y: 100 + wiggle },
    { x: 300 + wiggle, y: 100 + along },
    { x: 300 - along, y: 300 + wiggle },
    { x: 100 + wiggle, y: 300 - along },
  ];

  return sides[side] ?? { x: 100, y: 100 };
});

function measureSharpestTurn(points: readonly PixelPoint[]): number {
  const turns = points.map((point, index) => {
    const previous = points.at(index - 1) ?? point;
    const next = points[(index + 1) % points.length] ?? point;
    const incoming = Math.atan2(point.y - previous.y, point.x - previous.x);
    const outgoing = Math.atan2(next.y - point.y, next.x - point.x);
    const turn = Math.abs(outgoing - incoming);

    return Math.min(turn, 2 * Math.PI - turn);
  });

  return Math.max(...turns);
}

describe("smoothContour", () => {
  test("removes kinks and tiny zigzags", () => {
    expect(measureSharpestTurn(smoothContour(ZIGZAG_SQUARE))).toBeLessThan(Math.PI / 4);
  });

  test("leaves a small gap around the object in either winding", () => {
    for (const points of [ZIGZAG_SQUARE, ZIGZAG_SQUARE.toReversed()]) {
      const top = Math.min(...smoothContour(points).map((point) => point.y));

      expect(top).toBeLessThan(100);
      expect(top).toBeGreaterThan(93);
    }
  });
});
