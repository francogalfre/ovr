import { describe, expect, test } from "bun:test";

import type { DrawingEntry, OutlineMorph } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

import { OUTLINE_MORPH_IN_MILLISECONDS } from "@ovr/drawing/overlay/limits";
import { computeNextDrawingWork } from "@ovr/drawing/overlay/work";

const OLD_POINTS: NormalizedPoint[] = [
  { x: 100, y: 100 },
  { x: 300, y: 100 },
  { x: 300, y: 300 },
  { x: 100, y: 300 },
];

const NEW_POINTS: NormalizedPoint[] = [
  { x: 200, y: 200 },
  { x: 400, y: 200 },
  { x: 400, y: 400 },
  { x: 200, y: 400 },
];

function createEntry(morph: OutlineMorph | undefined): DrawingEntry {
  const entry: DrawingEntry = {
    drawing: {
      id: "outline-1",
      kind: "outline",
      style: "normal",
      target: "mug",
      points: NEW_POINTS,
    },
    createdAtInMilliseconds: 0,
    expiresAtInMilliseconds: null,
    isVisible: true,
  };

  return morph === undefined ? entry : { ...entry, morph };
}

describe("computeNextDrawingWork", () => {
  test("keeps animating while an outline morphs and stops after it ends", () => {
    const entry = createEntry({ points: OLD_POINTS, startedAtInMilliseconds: 1000 });

    expect(computeNextDrawingWork([entry], 1000, false).shouldAnimate).toBe(true);
    expect(
      computeNextDrawingWork([entry], 1000 + OUTLINE_MORPH_IN_MILLISECONDS - 1, false)
        .shouldAnimate,
    ).toBe(true);
    expect(
      computeNextDrawingWork([entry], 1000 + OUTLINE_MORPH_IN_MILLISECONDS, false).shouldAnimate,
    ).toBe(false);
  });

  test("does not animate a morph under reduced motion, or a hidden entry", () => {
    const entry = createEntry({ points: OLD_POINTS, startedAtInMilliseconds: 1000 });
    const hidden = { ...entry, isVisible: false };

    expect(computeNextDrawingWork([entry], 1100, true).shouldAnimate).toBe(false);
    expect(computeNextDrawingWork([hidden], 1100, false).shouldAnimate).toBe(false);
  });
});
