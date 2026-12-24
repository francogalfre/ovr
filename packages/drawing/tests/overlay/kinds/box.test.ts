import { describe, expect, test } from "bun:test";

import type { BoxDrawing } from "@ovr/contracts/overlay/drawing";

import { renderBox } from "@ovr/drawing/overlay/kinds/box";
import { CORNER_STROKE_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import type { DrawingRenderContext } from "@ovr/drawing/overlay/schema";

import {
  createBoxDrawing,
  createFakeDrawingSurface,
  createFakePath,
  TEST_PALETTE,
} from "@ovr/drawing/tests/overlay/fakes";
import type { FakeDrawingSurface } from "@ovr/drawing/tests/overlay/fakes";

function context(surface: FakeDrawingSurface, isMirrored = false): DrawingRenderContext {
  return {
    surface,
    projection: {
      videoSize: { width: 1000, height: 1000 },
      canvasSize: { width: 1000, height: 1000 },
      isMirrored,
    },
    palette: TEST_PALETTE,
    progress: 1,
    createPath: createFakePath,
  };
}

function cornersOf(drawing: BoxDrawing, isMirrored = false): { x: number; y: number }[] {
  const surface = createFakeDrawingSurface();

  renderBox(drawing, context(surface, isMirrored));

  return surface.curves.map(({ controlX, controlY }) => ({ x: controlX, y: controlY }));
}

const SQUARE: BoxDrawing = {
  ...createBoxDrawing(),
  box: { x: 400, y: 400, width: 200, height: 200 },
};

describe("renderBox", () => {
  test("hugs the box with a 6 px gap and a 2 px line", () => {
    const surface = createFakeDrawingSurface();

    renderBox(SQUARE, context(surface));

    expect(surface.curves.map((curve) => [curve.controlX, curve.controlY])).toEqual([
      [394, 394],
      [606, 394],
      [606, 606],
      [394, 606],
    ]);
    expect(surface.strokes[1]?.lineWidth).toBe(CORNER_STROKE_IN_PIXELS);
  });

  test("turns the corners with the object", () => {
    const [first] = cornersOf({ ...SQUARE, turn: Math.PI / 4 });

    expect(first?.x).toBeCloseTo(500, 5);
    expect(first?.y).toBeCloseTo(500 - 106 * Math.SQRT2, 5);
  });

  test("turns the other way on a mirrored camera", () => {
    const [first] = cornersOf({ ...SQUARE, turn: 0.2 }, true);
    const [plain] = cornersOf({ ...SQUARE, turn: -0.2 });

    expect(first?.x).toBeCloseTo(plain?.x ?? 0, 5);
    expect(first?.y).toBeCloseTo(plain?.y ?? 0, 5);
  });

  test("keeps the label horizontal above the turned corners", () => {
    const surface = createFakeDrawingSurface();

    renderBox({ ...SQUARE, turn: Math.PI / 4, text: "mouse" }, context(surface));

    expect(surface.texts[0]?.x).toBeCloseTo(500, 5);
    expect(surface.texts[0]?.y).toBeCloseTo(500 - 106 * Math.SQRT2 - 20, 5);
  });
});

function shownFrom(box: BoxDrawing["box"], turn = 0): { x: number; y: number }[] {
  return cornersOf({ ...SQUARE, box, turn });
}

function isInside({ x, y }: { x: number; y: number }): boolean {
  return x >= 12 && x <= 988 && y >= 12 && y <= 988;
}

describe("renderBox at the edge of the screen", () => {
  test.each([
    ["left", { x: -100, y: 400, width: 300, height: 200 }],
    ["right", { x: 800, y: 400, width: 300, height: 200 }],
    ["top", { x: 400, y: -100, width: 200, height: 300 }],
    ["bottom", { x: 400, y: 800, width: 200, height: 300 }],
  ])("shows four corners on screen when the box leaves at the %s", (_side, box) => {
    const corners = shownFrom(box);
    const turned = shownFrom(box, 0.4);

    expect(corners).toHaveLength(4);
    expect(corners.every(isInside)).toBe(true);
    expect(turned).toHaveLength(4);
    expect(turned.every(isInside)).toBe(true);
  });

  test("shows nothing for a box fully out of view", () => {
    expect(shownFrom({ x: 1200, y: 400, width: 200, height: 200 })).toEqual([]);
  });
});
