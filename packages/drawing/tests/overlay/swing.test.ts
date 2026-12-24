import { describe, expect, test } from "bun:test";

import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";

import { createDrawingStore } from "@ovr/drawing/overlay/store";
import { readShownTurn } from "@ovr/drawing/overlay/swing";
import { computeNextDrawingWork } from "@ovr/drawing/overlay/work";

import { createBoxDrawing } from "@ovr/drawing/tests/overlay/fakes";

const DEGREE = Math.PI / 180;

type TurnedEntry = {
  entry: DrawingEntry;
  turn: number;
};

function turnedEntry(degrees: number): TurnedEntry {
  let now = 0;
  const store = createDrawingStore(() => now);

  store.addDrawing(createBoxDrawing());
  now = 1000;
  store.updateDrawing({ ...createBoxDrawing(), turn: degrees * DEGREE });

  const [entry] = store.getDrawings();

  if (entry?.drawing.kind !== "box") {
    throw new Error("Expected a box");
  }

  return { entry, turn: entry.drawing.turn ?? 0 };
}

describe("turning a box", () => {
  test("ignores a turn under 2 degrees", () => {
    expect(turnedEntry(1.5).turn).toBe(0);
    expect(turnedEntry(-1.5).turn).toBe(0);
  });

  test("eases into a real turn", () => {
    const { entry, turn } = turnedEntry(20);

    expect(readShownTurn(entry, turn, 1000, false)).toBeCloseTo(0, 5);
    expect(readShownTurn(entry, turn, 1080, false)).toBeGreaterThan(10 * DEGREE);
    expect(readShownTurn(entry, turn, 1200, false)).toBeCloseTo(turn, 5);
    expect(computeNextDrawingWork([entry], 1080, false).shouldAnimate).toBe(true);
  });

  test("jumps under reduced motion", () => {
    const { entry, turn } = turnedEntry(20);

    expect(readShownTurn(entry, turn, 1000, true)).toBe(turn);
  });
});
