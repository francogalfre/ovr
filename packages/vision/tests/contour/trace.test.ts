import { describe, expect, test } from "bun:test";

import { isSelfCrossing } from "@ovr/vision/contour/crossing";
import { keepPieceAt } from "@ovr/vision/contour/piece";
import type { Mask } from "@ovr/vision/contour/schema";
import { simplifyRing } from "@ovr/vision/contour/simplify";
import { traceBoundary } from "@ovr/vision/contour/trace";

function readMask(rows: readonly string[]): Mask {
  const pixels = Uint8Array.from([...rows.join("")], (cell) => (cell === "#" ? 1 : 0));

  return { width: rows[0]?.length ?? 0, height: rows.length, pixels };
}

describe("mask to outline", () => {
  test("keeps only the piece under the point", () => {
    const mask = readMask(["##..#", "##..#", "....."]);

    expect(keepPieceAt(mask, { x: 0.5, y: 0.5 })?.pixels.join("")).toBe("110001100000000");
    expect(keepPieceAt(mask, { x: 2.5, y: 0.5 })).toBeNull();
  });

  test("traces the corners of a shape and leaves its hole out", () => {
    const corners = traceBoundary(readMask(["....", ".###", ".#.#", ".###"]));

    expect(corners).toEqual([
      { x: 1, y: 1 },
      { x: 4, y: 1 },
      { x: 4, y: 4 },
      { x: 1, y: 4 },
    ]);
  });

  test("returns a closed ring within the outline limits", () => {
    const circle = Array.from({ length: 400 }, (_value, index) => ({
      x: 50 + 40 * Math.cos((index / 400) * Math.PI * 2),
      y: 50 + 40 * Math.sin((index / 400) * Math.PI * 2),
    }));
    const ring = simplifyRing(circle) ?? [];

    expect(ring.length).toBeGreaterThanOrEqual(8);
    expect(ring.length).toBeLessThanOrEqual(40);
    expect(isSelfCrossing(ring)).toBe(false);
  });

  test("adds points to a rectangle until it has enough", () => {
    const corners = traceBoundary(readMask(["#####", "#####", "#####"]));

    expect(simplifyRing(corners)).toHaveLength(8);
  });
});
