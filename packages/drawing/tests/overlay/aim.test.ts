import { describe, expect, test } from "bun:test";

import { chooseAim, placeArrow } from "@ovr/drawing/overlay/aim";
import type { AimRequest, ArrowAim, ArrowSegment, PixelBox } from "@ovr/drawing/overlay/schema";

const CANVAS = { width: 390, height: 844 };

function request(box: PixelBox, avoided: PixelBox | null = null): AimRequest {
  return { box, canvasSize: CANVAS, avoided, previous: undefined };
}

type Aimed = {
  aim: ArrowAim;
  segment: ArrowSegment;
};

function aimAt(aimRequest: AimRequest): Aimed {
  const aim = chooseAim(aimRequest);

  if (aim === null) {
    throw new Error("Expected an aim");
  }

  return { aim, segment: placeArrow(aimRequest.box, aim) };
}

function squareAt(x: number, y: number, side = 40): PixelBox {
  return { x: x - side / 2, y: y - side / 2, width: side, height: side };
}

describe("chooseAim", () => {
  test("comes from above and a bit to the side when there is room", () => {
    const { aim, segment } = aimAt(request(squareAt(195, 422)));

    expect(aim.y).toBeLessThan(0);
    expect(Math.abs(aim.x)).toBeGreaterThan(0.3);
    expect(aim.length).toBe(96);
    expect(segment.from.y).toBeLessThan(segment.tip.y);
  });

  test("stops the tip 4 px from the edge of the box", () => {
    const target = squareAt(195, 422);
    const { segment } = aimAt(request(target));
    const horizontal = Math.max(target.x - segment.tip.x, segment.tip.x - target.x - 40, 0);
    const vertical = Math.max(target.y - segment.tip.y, segment.tip.y - target.y - 40, 0);

    expect(Math.max(horizontal, vertical)).toBeGreaterThan(2);
    expect(Math.hypot(horizontal, vertical)).toBeLessThanOrEqual(4.01);
  });

  test.each([
    ["top", 195, 22],
    ["bottom", 195, 822],
    ["left", 22, 422],
    ["right", 368, 422],
    ["top left", 22, 22],
    ["top right", 368, 22],
    ["bottom left", 22, 822],
    ["bottom right", 368, 822],
  ])("starts inside the screen for a target at the %s", (_edge, x, y) => {
    const { aim, segment } = aimAt(request(squareAt(x, y)));

    expect(aim.length).toBeGreaterThanOrEqual(64);
    expect(segment.from.x).toBeGreaterThanOrEqual(11.99);
    expect(segment.from.x).toBeLessThanOrEqual(378.01);
    expect(segment.from.y).toBeGreaterThanOrEqual(11.99);
    expect(segment.from.y).toBeLessThanOrEqual(832.01);
  });

  test("points at a target with no size", () => {
    const { segment } = aimAt(request({ x: 195, y: 422, width: 0, height: 0 }));

    expect(Math.hypot(segment.tip.x - 195, segment.tip.y - 422)).toBeCloseTo(4, 5);
  });

  test("does not cross its own label", () => {
    const label = { x: 195, y: 340, width: 120, height: 60 };
    const free = aimAt(request(squareAt(195, 422)));
    const { aim } = aimAt(request(squareAt(195, 422), label));

    expect(free.aim.x).toBeGreaterThan(0);
    expect(aim.x).toBeLessThan(0);
  });

  test("keeps its offset while the target moves and there is room", () => {
    const { aim } = aimAt(request(squareAt(195, 422)));

    expect(chooseAim({ ...request(squareAt(230, 400)), previous: aim })).toBe(aim);
  });

  test("turns to another side when the kept one leaves the screen", () => {
    const { aim } = aimAt(request(squareAt(195, 422)));
    const moved = chooseAim({ ...request(squareAt(368, 422)), previous: aim });

    expect(moved?.x).toBeLessThan(0);
  });

  test("has no aim when the box fills the screen", () => {
    expect(chooseAim(request({ x: 0, y: 0, ...CANVAS }))).toBeNull();
  });
});
