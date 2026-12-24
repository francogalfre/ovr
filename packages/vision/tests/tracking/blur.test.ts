import { describe, expect, test } from "bun:test";

import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { createTrackingEngine } from "@ovr/vision/tracking/engine";
import { TRACKING_FRAME_INTERVAL_IN_MILLISECONDS } from "@ovr/vision/tracking/limits";
import type { GrayFrame } from "@ovr/vision/tracking/schema";

import { createNoiseFrame } from "@ovr/vision/tests/tracking/fakes";

const BLUR_LENGTH = 41;

function blurHorizontally(frame: GrayFrame): GrayFrame {
  const pixels = new Uint8Array(frame.pixels);
  const half = Math.floor(BLUR_LENGTH / 2);
  const blurred = new Uint8Array(frame.pixels.length);

  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) {
      let sum = 0;
      let count = 0;

      for (let tap = -half; tap <= half; tap += 1) {
        const sourceX = x + tap;

        if (sourceX >= 0 && sourceX < frame.width) {
          sum += pixels[y * frame.width + sourceX] ?? 0;
          count += 1;
        }
      }

      blurred[y * frame.width + x] = Math.round(sum / count);
    }
  }

  return { ...frame, pixels: blurred };
}

function createBlurredFrame(step: number): GrayFrame {
  return blurHorizontally(createNoiseFrame(step * 4, 0));
}

function createMark() {
  const clock = { nowInMilliseconds: 0 };
  const engine = createTrackingEngine(() => clock.nowInMilliseconds);
  const drawing = createRingDrawing();

  engine.addDrawing(drawing, createNoiseFrame(0, 0));

  return { clock, engine, drawing };
}

describe("motion blur", () => {
  test("rides out a short blur and follows the object after it", () => {
    const { clock, engine } = createMark();
    let isVisible = true;

    for (let step = 1; step <= 15; step += 1) {
      clock.nowInMilliseconds += TRACKING_FRAME_INTERVAL_IN_MILLISECONDS;

      for (const update of engine.processFrame(createBlurredFrame(step))) {
        isVisible = update.isVisible;
      }
    }

    expect(isVisible).toBe(true);

    clock.nowInMilliseconds += TRACKING_FRAME_INTERVAL_IN_MILLISECONDS;
    const updates = engine.processFrame(createNoiseFrame(64, 0));

    expect(updates.at(-1)?.isVisible ?? isVisible).toBe(true);
  });

  test("hides the mark after a long blur", () => {
    const { clock, engine } = createMark();
    let isVisible = true;
    const frame = createBlurredFrame(10);

    for (let step = 1; step <= 40; step += 1) {
      clock.nowInMilliseconds += TRACKING_FRAME_INTERVAL_IN_MILLISECONDS;

      const updates = engine.processFrame(frame);
      const last = updates.at(-1);

      if (last !== undefined) {
        isVisible = last.isVisible;
      }
    }

    expect(isVisible).toBe(false);
  });
});
