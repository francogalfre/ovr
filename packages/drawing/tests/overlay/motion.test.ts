import { describe, expect, test } from "bun:test";

import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";

import {
  DRAWING_DRAW_IN_IN_MILLISECONDS,
  DRAWING_ENTRANCE_INITIAL_SCALE,
  DRAWING_FADE_OUT_IN_MILLISECONDS,
  DRAWING_LOST_FADE_OUT_IN_MILLISECONDS,
  DRAWING_LIFETIME_IN_MILLISECONDS,
} from "@ovr/drawing/overlay/limits";
import { computeDrawingAppearance } from "@ovr/drawing/overlay/motion";

import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

function createEntry(expiresAtInMilliseconds: number | null): DrawingEntry {
  return {
    drawing: createRingDrawing(),
    createdAtInMilliseconds: 0,
    expiresAtInMilliseconds,
    isVisible: true,
  };
}

describe("computeDrawingAppearance", () => {
  test("draws the mark in with a smooth progress", () => {
    const entry = createEntry(null);
    const start = computeDrawingAppearance(entry, 0, false);
    const middle = computeDrawingAppearance(entry, DRAWING_DRAW_IN_IN_MILLISECONDS / 2, false);
    const end = computeDrawingAppearance(entry, DRAWING_DRAW_IN_IN_MILLISECONDS, false);

    expect(start.opacity).toBe(0);
    expect(start.progress).toBe(0);
    expect(start.scale).toBe(DRAWING_ENTRANCE_INITIAL_SCALE);
    expect(middle.opacity).toBeGreaterThan(0);
    expect(middle.opacity).toBeLessThan(1);
    expect(middle.progress).toBeGreaterThan(0);
    expect(middle.progress).toBeLessThan(1);
    expect(middle.scale).toBeGreaterThan(DRAWING_ENTRANCE_INITIAL_SCALE);
    expect(middle.scale).toBeLessThan(1);
    expect(end.opacity).toBe(1);
    expect(end.progress).toBe(1);
    expect(end.scale).toBe(1);
  });

  test("skips the draw-in animation when reduced motion is preferred", () => {
    const entry = createEntry(null);

    expect(computeDrawingAppearance(entry, 0, true)).toEqual({
      opacity: 1,
      scale: 1,
      progress: 1,
    });
  });

  test("fades the drawing after its lifetime", () => {
    const entry = createEntry(DRAWING_LIFETIME_IN_MILLISECONDS);
    const beforeFade = computeDrawingAppearance(entry, DRAWING_LIFETIME_IN_MILLISECONDS, false);
    const duringFade = computeDrawingAppearance(
      entry,
      DRAWING_LIFETIME_IN_MILLISECONDS + DRAWING_FADE_OUT_IN_MILLISECONDS / 2,
      false,
    );
    const afterFade = computeDrawingAppearance(
      entry,
      DRAWING_LIFETIME_IN_MILLISECONDS + DRAWING_FADE_OUT_IN_MILLISECONDS,
      false,
    );

    expect(beforeFade.opacity).toBe(1);
    expect(duringFade.opacity).toBeCloseTo(0.5, 5);
    expect(afterFade.opacity).toBe(0);
  });

  test("never fades a drawing that the guide keeps", () => {
    const entry = createEntry(null);

    expect(
      computeDrawingAppearance(entry, DRAWING_LIFETIME_IN_MILLISECONDS * 5, false).opacity,
    ).toBe(1);
  });
});

describe("visibility fade", () => {
  test("fades a hidden mark out and a recovered one back in", () => {
    const hidden = {
      ...createEntry(null),
      isVisible: false,
      visibilityChangedAtInMilliseconds: 1000,
    };
    const shown = { ...hidden, isVisible: true };
    const halfwayOut = 1000 + DRAWING_LOST_FADE_OUT_IN_MILLISECONDS / 2;
    const halfwayIn = 1000 + DRAWING_FADE_OUT_IN_MILLISECONDS / 2;

    expect(computeDrawingAppearance(hidden, halfwayOut, false).opacity).toBeCloseTo(0.5, 5);
    expect(computeDrawingAppearance(shown, halfwayIn, false).opacity).toBeCloseTo(0.5, 5);
    expect(computeDrawingAppearance(hidden, 5000, false).opacity).toBe(0);
  });
});
