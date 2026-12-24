import { describe, expect, test } from "bun:test";

import { cutFromRing, findInnerPoint } from "@ovr/vision/contour/recut";
import type { Position, Rectangle } from "@ovr/vision/contour/schema";

import { paintPicture } from "@ovr/vision/tests/contour/pictures";

const SIZE = 60;

const SQUARE: Rectangle = { left: 15, top: 15, right: 45, bottom: 45 };

function squareRing(inset: number): Position[] {
  return [
    { x: inset, y: inset },
    { x: SIZE - inset, y: inset },
    { x: SIZE - inset, y: SIZE - inset },
    { x: inset, y: SIZE - inset },
  ];
}

function readBounds(positions: readonly Position[]): number[] {
  return [
    Math.min(...positions.map((point) => point.x)),
    Math.min(...positions.map((point) => point.y)),
    Math.max(...positions.map((point) => point.x)),
    Math.max(...positions.map((point) => point.y)),
  ];
}

describe("findInnerPoint", () => {
  test("finds a point inside the ring near its middle", () => {
    const ring = squareRing(15);
    const point = findInnerPoint(ring, SIZE, SIZE);

    expect(point.x).toBeGreaterThanOrEqual(15);
    expect(point.x).toBeLessThanOrEqual(45);
    expect(point.y).toBeGreaterThanOrEqual(15);
    expect(point.y).toBeLessThanOrEqual(45);
  });
});

describe("cutFromRing", () => {
  test("cuts the object from a ring around it", () => {
    const image = paintPicture({ width: SIZE, height: SIZE, patches: [SQUARE] });
    const ring = cutFromRing(image, squareRing(15), null);

    expect(ring).not.toBeNull();

    const [left = 0, top = 0, right = 0, bottom = 0] = readBounds(ring ?? []);

    expect(ring?.length).toBeGreaterThanOrEqual(8);
    expect(ring?.length).toBeLessThanOrEqual(40);
    expect(Math.abs(left - 15)).toBeLessThan(4);
    expect(Math.abs(top - 15)).toBeLessThan(4);
    expect(Math.abs(right - 45)).toBeLessThan(4);
    expect(Math.abs(bottom - 45)).toBeLessThan(4);
  });

  test("gives up when the ring leaves nothing certain outside", () => {
    const image = paintPicture({ width: SIZE, height: SIZE, patches: [SQUARE] });

    expect(
      cutFromRing(
        image,
        [
          { x: 1, y: 1 },
          { x: SIZE - 1, y: 1 },
          { x: SIZE - 1, y: SIZE - 1 },
          { x: 1, y: SIZE - 1 },
        ],
        null,
      ),
    ).toBeNull();
  });
});
