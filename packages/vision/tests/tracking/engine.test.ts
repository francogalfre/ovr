import { describe, expect, test } from "bun:test";

import { createBoxDrawing, createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { createTrackingEngine } from "@ovr/vision/tracking/engine";

import {
  createFlatFrame,
  createSteppingClock,
  createTexturedFrame,
  normalizedPointFromPixel,
} from "@ovr/vision/tests/tracking/fakes";

const LOST_FRAME_COUNT = 3;

function createRingAtPixel(x: number, y: number, width: number, height: number) {
  return {
    ...createRingDrawing(),
    center: normalizedPointFromPixel({ x, y }, width, height),
  };
}

describe("tracking engine", () => {
  test("tracks a ring to a shifted position and hides it when the patch is missing", () => {
    const width = 160;
    const height = 120;
    const engine = createTrackingEngine(createSteppingClock(250));
    const drawing = createRingAtPixel(80, 60, width, height);

    engine.addDrawing(drawing);

    const originalFrame = createTexturedFrame({
      width,
      height,
      offsetX: 0,
      offsetY: 0,
      seed: 1,
    });
    expect(engine.processFrame(originalFrame)).toEqual([]);

    const shiftedFrame = createTexturedFrame({
      width,
      height,
      offsetX: 5,
      offsetY: -4,
      seed: 1,
    });
    const shiftedUpdate = engine.processFrame(shiftedFrame)[0];
    const expectedCenter = normalizedPointFromPixel({ x: 85, y: 56 }, width, height);

    expect(shiftedUpdate?.isVisible).toBe(true);

    if (shiftedUpdate?.drawing.kind !== "ring") {
      throw new Error("Expected a ring drawing");
    }

    expect(Math.abs(shiftedUpdate.drawing.center.x - expectedCenter.x)).toBeLessThanOrEqual(
      1000 / width + 0.001,
    );
    expect(Math.abs(shiftedUpdate.drawing.center.y - expectedCenter.y)).toBeLessThanOrEqual(
      1000 / height + 0.001,
    );

    const missingUpdates = Array.from({ length: LOST_FRAME_COUNT }).flatMap(() =>
      engine.processFrame(createFlatFrame(width, height, 120)),
    );

    expect(missingUpdates[0]?.isVisible).toBe(false);
  });

  test("moves a box with its tracked center and keeps its size", () => {
    const width = 160;
    const height = 120;
    const engine = createTrackingEngine(createSteppingClock(250));
    const drawing = {
      ...createBoxDrawing(),
      box: {
        x: normalizedPointFromPixel({ x: 60, y: 40 }, width, height).x,
        y: normalizedPointFromPixel({ x: 60, y: 40 }, width, height).y,
        width: normalizedPointFromPixel({ x: 40, y: 0 }, width, height).x,
        height: normalizedPointFromPixel({ x: 0, y: 40 }, width, height).y,
      },
    };

    engine.addDrawing(drawing);
    engine.processFrame(createTexturedFrame({ width, height, offsetX: 0, offsetY: 0, seed: 2 }));
    const update = engine.processFrame(
      createTexturedFrame({ width, height, offsetX: 4, offsetY: 3, seed: 2 }),
    )[0];

    expect(update?.isVisible).toBe(true);

    if (update?.drawing.kind !== "box") {
      throw new Error("Expected a box drawing");
    }

    expect(update.drawing.box.width).toBeCloseTo(drawing.box.width, 5);
    expect(update.drawing.box.height).toBeCloseTo(drawing.box.height, 5);
    expect(update.drawing.box.x).toBeGreaterThan(drawing.box.x);
    expect(update.drawing.box.y).toBeGreaterThan(drawing.box.y);
  });

  test("removes a drawing from future frames", () => {
    const width = 160;
    const height = 120;
    const engine = createTrackingEngine(createSteppingClock(250));

    engine.addDrawing(createRingAtPixel(80, 60, width, height));
    engine.removeDrawing("ring-1");

    const updates = engine.processFrame(
      createTexturedFrame({ width, height, offsetX: 0, offsetY: 0, seed: 1 }),
    );

    expect(updates).toHaveLength(0);
  });
});
