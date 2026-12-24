import { describe, expect, test } from "bun:test";

import type { ArrowDrawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { measureHeadLength } from "@ovr/drawing/overlay/kinds/head";
import { renderArrow } from "@ovr/drawing/overlay/kinds/arrow";
import { projectBox } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext } from "@ovr/drawing/overlay/schema";
import { planArrow } from "@ovr/drawing/overlay/course";
import { pointOnCurve } from "@ovr/drawing/overlay/bend";

import {
  createFakeDrawingSurface,
  createFakePath,
  TEST_PALETTE,
} from "@ovr/drawing/tests/overlay/fakes";
import type { FakeDrawingSurface } from "@ovr/drawing/tests/overlay/fakes";

const projection = {
  videoSize: { width: 1000, height: 1000 },
  canvasSize: { width: 1000, height: 1000 },
  isMirrored: false,
};

const POINTER: ArrowDrawing = {
  id: "pointer-1",
  kind: "arrow",
  style: "normal",
  target: "the letter A",
  to: { x: 500, y: 500 },
  tipBox: { x: 480, y: 480, width: 40, height: 40 },
};

const LINK: ArrowDrawing = {
  ...POINTER,
  id: "link-1",
  from: { x: 200, y: 500 },
  toTarget: "the hole",
};

type Ends = {
  from: PixelPoint;
  tip: PixelPoint;
};

function context(surface: FakeDrawingSurface, progress = 1): DrawingRenderContext {
  return { surface, projection, palette: TEST_PALETTE, progress, createPath: createFakePath };
}

function courseOf(drawing: ArrowDrawing): Ends {
  const course = planArrow(drawing, context(createFakeDrawingSurface()));

  if (course === null) {
    throw new Error("Expected a course");
  }

  return { from: course.curve.from, tip: pointOnCurve(course.curve, course.share) };
}

describe("renderArrow", () => {
  test("fills a head on a one target arrow", () => {
    const surface = createFakeDrawingSurface();

    renderArrow(POINTER, context(surface));

    expect(surface.fills).toEqual([TEST_PALETTE.white]);
  });

  test("points from outside the box to 4 px short of its edge", () => {
    const { from, tip } = courseOf(POINTER);
    const box = projectBox({ x: 480, y: 480, width: 40, height: 40 }, projection);

    expect(Math.hypot(from.x - tip.x, from.y - tip.y)).toBeCloseTo(96, 5);
    expect(tip.y).toBeLessThanOrEqual(box.y);
    expect(box.y - tip.y).toBeLessThanOrEqual(4.01);
  });

  test("goes from the first target to the edge of the second", () => {
    const { from, tip } = courseOf(LINK);

    expect(from).toEqual({ x: 200, y: 500 });
    expect(tip.x).toBeGreaterThan(460);
    expect(tip.x).toBeLessThanOrEqual(476.01);
  });

  test("goes to the point of the second target without a box", () => {
    const { tipBox: _tipBox, ...drawing } = LINK;

    expect(courseOf(drawing).tip).toEqual({ x: 500, y: 500 });
  });

  test("points at the target when both ends are inside its box", () => {
    const { from } = courseOf({ ...LINK, from: { x: 495, y: 500 } });

    expect(Math.hypot(from.x - 500, from.y - 500)).toBeGreaterThan(64);
  });

  test("has no head while the line has not arrived and a whole one when drawn", () => {
    const early = createFakeDrawingSurface();
    const late = createFakeDrawingSurface();

    renderArrow(POINTER, context(early, 0.5));
    renderArrow(POINTER, context(late, 1));

    expect(early.fills).toHaveLength(0);
    expect(late.fills).toHaveLength(1);
  });

  test("scales the head between 8 and 12 px", () => {
    expect(measureHeadLength(10)).toBe(8);
    expect(measureHeadLength(40)).toBe(10);
    expect(measureHeadLength(96)).toBe(12);
  });
});
