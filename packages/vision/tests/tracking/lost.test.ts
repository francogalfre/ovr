import { describe, expect, test } from "bun:test";

import { computeDrawingAppearance } from "@ovr/drawing/overlay/motion";
import { createDrawingStore } from "@ovr/drawing/overlay/store";
import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { createTrackingEngine } from "@ovr/vision/tracking/engine";
import { TRACKING_FRAME_INTERVAL_IN_MILLISECONDS } from "@ovr/vision/tracking/limits";
import type { GrayFrame } from "@ovr/vision/tracking/schema";

import { createFlatFrame, createNoiseFrame } from "@ovr/vision/tests/tracking/fakes";

const OBJECT_IN_VIEW = createNoiseFrame(0, 0);

const WALL = createFlatFrame(640, 360, 120);

const HAND_HALF_SIZE_IN_PIXELS = 60;

function createCoveredFrame(centerX: number, centerY: number): GrayFrame {
  const pixels = new Uint8Array(OBJECT_IN_VIEW.pixels);

  for (let y = centerY - HAND_HALF_SIZE_IN_PIXELS; y < centerY + HAND_HALF_SIZE_IN_PIXELS; y += 1) {
    pixels.fill(
      150,
      y * OBJECT_IN_VIEW.width + centerX - HAND_HALF_SIZE_IN_PIXELS,
      y * OBJECT_IN_VIEW.width + centerX + HAND_HALF_SIZE_IN_PIXELS,
    );
  }

  return { ...OBJECT_IN_VIEW, pixels };
}

function createMarkOnCamera() {
  const clock = { nowInMilliseconds: 0 };
  const readNow = (): number => clock.nowInMilliseconds;
  const engine = createTrackingEngine(readNow);
  const store = createDrawingStore(readNow);
  const drawing = createRingDrawing();

  store.addDrawing(drawing);
  engine.addDrawing(drawing, OBJECT_IN_VIEW);

  function watch(frame: GrayFrame, durationInMilliseconds: number): number[] {
    const opacities: number[] = [];
    const end = clock.nowInMilliseconds + durationInMilliseconds;

    while (clock.nowInMilliseconds < end) {
      clock.nowInMilliseconds += TRACKING_FRAME_INTERVAL_IN_MILLISECONDS;

      for (const update of engine.processFrame(frame)) {
        if (update.isVisible) {
          store.updateDrawing(update.drawing);
        } else {
          store.hideDrawing(update.drawingId);
        }
      }

      const [entry] = store.getDrawings();

      if (entry !== undefined) {
        opacities.push(computeDrawingAppearance(entry, clock.nowInMilliseconds, false).opacity);
      }
    }

    return opacities;
  }

  watch(OBJECT_IN_VIEW, 1000);

  return { watch };
}

const CENTER = { x: 320, y: 180 };

describe("lost marks", () => {
  test("is gone in under a second when the camera moves away", () => {
    const { watch } = createMarkOnCamera();

    const opacities = watch(WALL, 1000);
    const goneAfterFrames = opacities.indexOf(0) + 1;

    expect(goneAfterFrames).toBeGreaterThan(0);
    expect(goneAfterFrames * TRACKING_FRAME_INTERVAL_IN_MILLISECONDS).toBeLessThan(1000);
  });

  test("comes back when its object is found again", () => {
    const { watch } = createMarkOnCamera();

    watch(WALL, 2000);

    expect(watch(OBJECT_IN_VIEW, 600).at(-1)).toBe(1);
  });

  test("does not flicker on a short blur", () => {
    const { watch } = createMarkOnCamera();

    const opacities = [...watch(WALL, 350), ...watch(OBJECT_IN_VIEW, 500)];

    expect(opacities.every((opacity) => opacity === 1)).toBe(true);
  });

  test("does not flicker while a hand passes over the object", () => {
    const { watch } = createMarkOnCamera();
    const covered = createCoveredFrame(CENTER.x, CENTER.y);

    const opacities = [...watch(covered, 400), ...watch(OBJECT_IN_VIEW, 500)];

    expect(opacities.every((opacity) => opacity === 1)).toBe(true);
  });
});
