import { describe, expect, test } from "bun:test";

import type { OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

import { OUTLINE_MORPH_IN_MILLISECONDS } from "@ovr/drawing/overlay/limits";
import { morphOutline, resampleRing } from "@ovr/drawing/overlay/morph";

const START = 1000;

const OLD_POINTS: NormalizedPoint[] = [
  { x: 100, y: 100 },
  { x: 300, y: 100 },
  { x: 300, y: 300 },
  { x: 100, y: 300 },
];

const NEW_POINTS: NormalizedPoint[] = [
  { x: 200, y: 200 },
  { x: 600, y: 200 },
  { x: 600, y: 600 },
  { x: 200, y: 600 },
];

function createDrawing(points: NormalizedPoint[]): OutlineDrawing {
  return {
    id: "outline-1",
    kind: "outline",
    style: "normal",
    target: "mug",
    color: "blue",
    text: "Mug",
    points,
  };
}

describe("resampleRing", () => {
  test("spreads the requested number of points around the ring", () => {
    const ring = resampleRing(OLD_POINTS, 8);

    expect(ring).toHaveLength(8);
    expect(ring[0]).toEqual(OLD_POINTS[0]);
    expect(ring[2]).toEqual({ x: 300, y: 100 });
    expect(ring[4]).toEqual({ x: 300, y: 300 });
    expect(ring[6]).toEqual({ x: 100, y: 300 });
  });
});

describe("morphOutline", () => {
  test("starts on the old ring, blends in the middle and ends on the new one", () => {
    const drawing = createDrawing(NEW_POINTS);
    const morph = { points: OLD_POINTS, startedAtInMilliseconds: START };
    const start = morphOutline(drawing, morph, START, false);
    const middle = morphOutline(drawing, morph, START + OUTLINE_MORPH_IN_MILLISECONDS / 2, false);
    const end = morphOutline(drawing, morph, START + OUTLINE_MORPH_IN_MILLISECONDS, false);

    expect(start.points).toEqual(OLD_POINTS);
    expect(end.points).toEqual(NEW_POINTS);
    expect(middle.points).toHaveLength(4);
    expect(middle.points[0]?.x).toBeGreaterThan(100);
    expect(middle.points[0]?.x).toBeLessThan(200);
    expect(middle.points[0]?.y).toBeGreaterThan(100);
    expect(middle.points[0]?.y).toBeLessThan(200);
    expect(middle).toMatchObject({ color: "blue", text: "Mug", target: "mug" });
  });

  test("jumps to the new ring under reduced motion", () => {
    const drawing = createDrawing(NEW_POINTS);
    const morph = { points: OLD_POINTS, startedAtInMilliseconds: START };

    expect(morphOutline(drawing, morph, START, true).points).toEqual(NEW_POINTS);
  });

  test("handles rings with different lengths and winding", () => {
    const drawing = createDrawing(NEW_POINTS.toReversed());
    const morph = { points: OLD_POINTS, startedAtInMilliseconds: START };
    const middle = morphOutline(drawing, morph, START + OUTLINE_MORPH_IN_MILLISECONDS / 2, false);

    expect(middle.points.length).toBe(4);

    for (const point of middle.points) {
      expect(point.x).toBeGreaterThanOrEqual(100);
      expect(point.x).toBeLessThanOrEqual(600);
      expect(point.y).toBeGreaterThanOrEqual(100);
      expect(point.y).toBeLessThanOrEqual(600);
    }
  });
});
