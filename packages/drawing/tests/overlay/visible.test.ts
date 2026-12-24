import { describe, expect, test } from "bun:test";

import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { CORNER_SCREEN_MARGIN_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import { findVisiblePart, keepInside } from "@ovr/drawing/overlay/visible";

const CANVAS = { width: 400, height: 800 };

const MARGIN = CORNER_SCREEN_MARGIN_IN_PIXELS;

const STYLE = { armLength: 24, radius: 8 };

function place({ x, y }: PixelPoint): PixelPoint {
  return { x: x - 40, y };
}

describe("findVisiblePart", () => {
  test("leaves a box inside the screen as it is", () => {
    const box = { x: 100, y: 100, width: 100, height: 100 };

    expect(findVisiblePart(box, 0, CANVAS)).toEqual(box);
  });

  test.each([
    ["left", { x: -50, y: 100, width: 150, height: 100 }, { x: MARGIN, width: 88 }],
    ["right", { x: 300, y: 100, width: 150, height: 100 }, { x: 300, width: 88 }],
    ["top", { x: 100, y: -50, width: 100, height: 150 }, { y: MARGIN, height: 88 }],
    ["bottom", { x: 100, y: 700, width: 100, height: 150 }, { y: 700, height: 88 }],
  ])("places the corners on what shows at the %s", (_side, box, expected) => {
    expect(findVisiblePart(box, 0, CANVAS)).toMatchObject(expected);
  });

  test.each([
    { x: -200, y: 100, width: 100, height: 100 },
    { x: 500, y: 100, width: 100, height: 100 },
    { x: 100, y: 900, width: 100, height: 100 },
    { x: -95, y: 100, width: 100, height: 100 },
  ])("shows nothing for a box out of view %p", (box) => {
    expect(findVisiblePart(box, 0, CANVAS)).toBeNull();
  });
});

describe("keepInside", () => {
  test("shifts a turned corner and its arms back inside", () => {
    const pin = { x: 20, y: 20, horizontalDirection: 1, verticalDirection: 1 } as const;
    const { placed } = keepInside(pin, STYLE, place, CANVAS);

    expect(placed(pin)).toEqual({ x: MARGIN, y: 20 });
  });
});
