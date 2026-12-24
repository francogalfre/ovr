import { describe, expect, test } from "bun:test";

import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import { videoPointFromNormalizedPoint } from "@ovr/drawing/overlay/project";
import { createLabelDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { createTrackingEngine } from "@ovr/vision/tracking/engine";

import {
  createMovedNoiseFrame,
  createNoiseFrame,
  createSteppingClock,
  moveWithFrame,
  normalizedPointFromPixel,
} from "@ovr/vision/tests/tracking/fakes";

const FRAME = { width: 640, height: 360 };

const CORNERS: readonly PixelPoint[] = [
  { x: 250, y: 120 },
  { x: 390, y: 120 },
  { x: 390, y: 170 },
  { x: 390, y: 240 },
  { x: 320, y: 240 },
  { x: 250, y: 240 },
  { x: 250, y: 170 },
  { x: 320, y: 120 },
];

const STEP_COUNT = 20;

const ZOOMED = { scale: 1.3, turnInRadians: Math.PI / 9 };

function follow(drawing: Drawing): Drawing {
  const engine = createTrackingEngine(createSteppingClock(60));
  let followed = drawing;

  engine.addDrawing(drawing, createNoiseFrame(0, 0));

  for (let step = 1; step <= STEP_COUNT; step += 1) {
    const frame = createMovedNoiseFrame({
      scale: 1 + ((ZOOMED.scale - 1) * step) / STEP_COUNT,
      turnInRadians: (ZOOMED.turnInRadians * step) / STEP_COUNT,
    });

    for (const update of engine.processFrame(frame)) {
      expect(update.isVisible).toBe(true);
      followed = update.drawing;
    }
  }

  return followed;
}

describe("zoom and turn", () => {
  test("keeps an outline on its object after a 30 percent zoom and a 20 degree turn", () => {
    const moved = follow({
      id: "outline-1",
      kind: "outline",
      style: "normal",
      target: "mouse",
      points: CORNERS.map((corner) => normalizedPointFromPixel(corner, 640, 360)),
    });

    if (moved.kind !== "outline") {
      throw new Error("Expected an outline");
    }

    for (const [index, corner] of CORNERS.entries()) {
      const expected = moveWithFrame(ZOOMED, corner);
      const point = videoPointFromNormalizedPoint(moved.points[index] ?? { x: 0, y: 0 }, FRAME);

      expect(Math.hypot(point.x - expected.x, point.y - expected.y)).toBeLessThan(5);
    }
  });

  test("grows a box with the zoom", () => {
    const start = normalizedPointFromPixel({ x: 250, y: 120 }, 640, 360);
    const size = normalizedPointFromPixel({ x: 140, y: 120 }, 640, 360);
    const moved = follow({
      id: "box-1",
      kind: "box",
      style: "normal",
      target: "phone",
      box: { x: start.x, y: start.y, width: size.x, height: size.y },
    });

    if (moved.kind !== "box") {
      throw new Error("Expected a box");
    }

    expect(moved.box.width / size.x).toBeGreaterThan(1.25);
  });

  test("tells a label how much its object grew", () => {
    const moved = follow(createLabelDrawing());

    expect(moved.kind === "label" ? moved.scale : 0).toBeCloseTo(1.3, 1);
  });
});
