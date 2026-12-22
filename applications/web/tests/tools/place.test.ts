import { describe, expect, test } from "bun:test";

import { placeSketch } from "@/tools/place";
import type { SketchPlacementRequest } from "@/tools/schema";

const FRAME_SIZE = { width: 1280, height: 720 };

function place(overrides: Partial<SketchPlacementRequest> = {}) {
  return placeSketch({
    strokes: [
      {
        points: [
          [-50, 0],
          [1000, 2000],
        ],
        isClosed: true,
        isSmooth: true,
      },
    ],
    placement: "center",
    frameSize: FRAME_SIZE,
    isMirrored: false,
    ...overrides,
  });
}

function measureOnScreen(points: readonly { x: number; y: number }[]) {
  const [first, second] = points;

  return {
    width: (((second?.x ?? 0) - (first?.x ?? 0)) / 1000) * FRAME_SIZE.width,
    height: (((second?.y ?? 0) - (first?.y ?? 0)) / 1000) * FRAME_SIZE.height,
  };
}

describe("placeSketch", () => {
  test("clamps the square and keeps it square at 60 percent in the center", () => {
    const [figure] = place();
    const size = measureOnScreen(figure?.points ?? []);

    expect(size.width).toBeCloseTo(432);
    expect(size.height).toBeCloseTo(432);
    expect(figure?.points[0]).toEqual({ x: 331.25, y: 200 });
    expect(figure).toMatchObject({ kind: "path", closed: true, smooth: true });
  });

  test("uses a 38 percent square for a side placement", () => {
    const [figure] = place({ placement: "left" });
    const size = measureOnScreen(figure?.points ?? []);
    const [first] = figure?.points ?? [];

    expect(size.width).toBeCloseTo(273.6);
    expect(size.height).toBeCloseTo(273.6);
    expect(first?.x).toBeLessThan(240);
  });

  test("flips horizontally for a mirrored preview so the screen shows it as drawn", () => {
    const [plain] = place({ placement: "right" });
    const [mirrored] = place({ placement: "right", isMirrored: true });

    expect(mirrored?.points[0]?.x).toBeCloseTo(1000 - (plain?.points[0]?.x ?? 0));
    expect(mirrored?.points[0]?.y).toBe(plain?.points[0]?.y ?? 0);
  });
});
