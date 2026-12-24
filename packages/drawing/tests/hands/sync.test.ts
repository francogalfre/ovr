import { describe, expect, test } from "bun:test";

import { createHandsStore } from "@ovr/drawing/hands/store";
import { startHandsSync } from "@ovr/drawing/hands/sync";
import { createDrawingStore } from "@ovr/drawing/overlay/store";

const ID = "call-1-hands-1";

function createSyncHarness() {
  const drawingStore = createDrawingStore(() => 0);
  const handsStore = createHandsStore();
  const repeating = new Set<() => void>();
  const losses: (() => void)[] = [];
  let now = 100_000;
  const sync = startHandsSync({
    drawingStore,
    handsStore,
    readCanvasSize: () => ({ width: 1000, height: 1000 }),
    readVideoSize: () => ({ width: 1000, height: 1000 }),
    createStage: async (onContextLost) => {
      losses.push(onContextLost);

      return { show: () => {}, dispose: () => {} };
    },
    reportFailure: () => {},
    readTimeInMilliseconds: () => now,
    startRepeating: (task) => {
      repeating.add(task);

      return () => repeating.delete(task);
    },
  });
  const showHands = (): void => {
    handsStore.add(ID, {
      action: {
        hand: "right",
        target: "knob",
        movement: "turn",
        grip: "pinch",
        direction: "clockwise",
        turns: 1,
        distance: 1,
        facing: "viewer",
        centimeters: 4,
      },
      order: "together",
      index: 0,
      showId: "call-1",
    });
    drawingStore.addDrawing({
      id: ID,
      kind: "box",
      style: "normal",
      target: "knob",
      box: { x: 400, y: 400, width: 200, height: 200 },
      isAnchorOnly: true,
    });
  };
  const loseContext = (): void => losses.at(-1)?.();
  const passTime = (milliseconds: number): void => {
    now += milliseconds;
  };
  const isShown = (): boolean => drawingStore.getDrawings().length > 0;

  return { drawingStore, repeating, losses, sync, showHands, loseContext, passTime, isShown };
}

describe("hands sync", () => {
  test("reads the layout again and again only while there are hands", () => {
    const harness = createSyncHarness();

    expect(harness.repeating.size).toBe(0);
    harness.showHands();
    expect(harness.repeating.size).toBe(1);
    harness.drawingStore.clearDrawings();
    expect(harness.repeating.size).toBe(0);
    harness.showHands();
    harness.sync.stop();
    expect(harness.repeating.size).toBe(0);
  });

  test("gives up after losses in a row", () => {
    const harness = createSyncHarness();
    harness.showHands();

    for (let loss = 0; loss < 4; loss += 1) {
      harness.loseContext();
    }

    expect(harness.isShown()).toBe(false);
  });

  test("keeps the hands through losses far apart", () => {
    const harness = createSyncHarness();
    harness.showHands();

    for (let loss = 0; loss < 10; loss += 1) {
      harness.passTime(60_000);
      harness.loseContext();
    }

    expect(harness.isShown()).toBe(true);
    expect(harness.losses).toHaveLength(11);
  });
});
