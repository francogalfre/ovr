import { describe, expect, test } from "bun:test";

import type { Drawing } from "@ovr/contracts/overlay/drawing";
import {
  createArrowDrawing,
  createBoxDrawing,
  createFigureDrawing,
  createLabelDrawing,
  createRingDrawing,
} from "@ovr/drawing/tests/overlay/fakes";

import { doesDrawingTrack } from "@ovr/vision/tracking/eligibility";
import { createTrackingEngine } from "@ovr/vision/tracking/engine";
import { INITIAL_REGISTRATION_ID } from "@ovr/vision/tracking/limits";
import type { TrackingEngine, TrackingUpdate } from "@ovr/vision/tracking/schema";
import { listDrawingTargets } from "@ovr/vision/tracking/targets";

import {
  createFlatFrame,
  createNoiseFrame,
  createSteppingClock,
} from "@ovr/vision/tests/tracking/fakes";

const DRAWINGS: readonly Drawing[] = [
  createRingDrawing(),
  createArrowDrawing(),
  createBoxDrawing(),
  createLabelDrawing(),
  createFigureDrawing([
    {
      kind: "line",
      from: { x: 300, y: 600 },
      to: { x: 500, y: 700 },
      color: "white",
      width: "thin",
    },
  ]),
];

const LOST_FRAME_COUNT = 3;

function loseFrames(engine: TrackingEngine): TrackingUpdate[] {
  return Array.from({ length: LOST_FRAME_COUNT }).flatMap(() =>
    engine.processFrame(createFlatFrame(640, 360, 120)),
  );
}

function expectShift(before: Drawing, after: Drawing, offsetX: number, offsetY: number): void {
  const moved = listDrawingTargets(after);

  for (const [index, target] of listDrawingTargets(before).entries()) {
    expect(Math.abs((moved[index]?.point.x ?? 0) - target.point.x - offsetX / 0.64)).toBeLessThan(
      2,
    );
    expect(Math.abs((moved[index]?.point.y ?? 0) - target.point.y - offsetY / 0.36)).toBeLessThan(
      3,
    );
  }
}

describe("following marks", () => {
  test("moves every kind of mark by the same amount as the image", () => {
    for (const drawing of DRAWINGS) {
      const engine = createTrackingEngine(createSteppingClock(250));

      engine.addDrawing(drawing, createNoiseFrame(0, 0));

      const [update] = engine.processFrame(createNoiseFrame(12, -8));

      expect(update?.isVisible).toBe(true);
      expectShift(drawing, update?.drawing ?? drawing, 12, -8);
    }
  });

  test("finds the mark after the camera moved between the captured and the current frame", () => {
    const engine = createTrackingEngine(createSteppingClock(250));
    const drawing = createRingDrawing();

    engine.addDrawing(drawing, createNoiseFrame(0, 0));

    const [update] = engine.processFrame(createNoiseFrame(130, 60));

    expectShift(drawing, update?.drawing ?? drawing, 130, 60);
  });

  test("fades a lost mark without moving it and recovers it far away", () => {
    const engine = createTrackingEngine(createSteppingClock(250));
    const drawing = createRingDrawing();

    engine.addDrawing(drawing, createNoiseFrame(0, 0));

    const lost = loseFrames(engine);

    expect(lost).toEqual([
      {
        drawingId: drawing.id,
        drawing,
        isVisible: false,
        registrationId: INITIAL_REGISTRATION_ID,
        matchedShare: 0,
      },
    ]);

    const [recovered] = engine.processFrame(createNoiseFrame(-100, 40));

    expect(recovered?.isVisible).toBe(true);
    expectShift(drawing, recovered?.drawing ?? drawing, -100, 40);
  });

  test("never jumps to an unrelated image", () => {
    const engine = createTrackingEngine(createSteppingClock(250));
    const drawing = createRingDrawing();

    engine.addDrawing(drawing, createNoiseFrame(0, 0));

    const updates = Array.from({ length: LOST_FRAME_COUNT }).flatMap(() =>
      engine.processFrame(createNoiseFrame(5000, 3000)),
    );

    expect(updates).toEqual([
      {
        drawingId: drawing.id,
        drawing,
        isVisible: false,
        registrationId: INITIAL_REGISTRATION_ID,
        matchedShare: 0,
      },
    ]);
  });

  test("leaves a mark over a flat surface where it is, visible", () => {
    const engine = createTrackingEngine(createSteppingClock(250));

    engine.addDrawing(createRingDrawing(), createFlatFrame(640, 360, 120));

    expect(loseFrames(engine)).toEqual([]);
  });

  test("tracks freeform figures but never sketches", () => {
    const sketch = { ...createFigureDrawing([]), target: "a chair" };

    expect(DRAWINGS.every(doesDrawingTrack)).toBe(true);
    expect(doesDrawingTrack(sketch)).toBe(false);
  });
});
