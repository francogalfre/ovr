import { describe, expect, test } from "bun:test";

import { Group } from "three";

import { createDrawingStore } from "@ovr/drawing/overlay/store";
import type { SolidPlacement, Stage } from "@ovr/drawing/solid/schema";
import { createSolidStore } from "@ovr/drawing/solid/store";
import { removeSolidDrawings, startSolidSync } from "@ovr/drawing/solid/sync";

const SIZE = { width: 1280, height: 720 };

function createSync(failingStageCount = 0) {
  const drawingStore = createDrawingStore(() => 0);
  const solidStore = createSolidStore();
  const shown: (readonly SolidPlacement[])[] = [];
  const failures = { isShowBroken: false };
  const stage: Stage & { disposedCount: number } = {
    disposedCount: 0,
    show: (placements) => {
      if (failures.isShowBroken) {
        throw new Error("odd model");
      }

      shown.push(placements);
    },
    dispose: () => {
      stage.disposedCount += 1;
    },
  };
  let stageCount = 0;
  const clock = { nowInMilliseconds: 0 };
  const contextLosses: (() => void)[] = [];
  const sync = startSolidSync({
    drawingStore,
    solidStore,
    readCanvasSize: () => SIZE,
    readVideoSize: () => SIZE,
    isMirrored: false,
    createStage: async (onContextLost) => {
      stageCount += 1;
      contextLosses.push(onContextLost);

      if (stageCount <= failingStageCount) {
        throw new Error("chunk failed to load");
      }

      return stage;
    },
    reportFailure: () => {},
    readTimeInMilliseconds: () => clock.nowInMilliseconds,
  });

  function addSolid(): void {
    solidStore.addSolid("one", {
      model: new Group(),
      anchor: { kind: "point", target: "board", sideRatio: 0.2 },
    });
    drawingStore.addDrawing({
      id: "one",
      kind: "label",
      style: "normal",
      target: "board",
      text: "Tomato",
      point: { x: 500, y: 500 },
    });
  }

  return {
    drawingStore,
    solidStore,
    shown,
    stage,
    sync,
    addSolid,
    failures,
    clock,
    readStageCount: () => stageCount,
    loseContext: () => contextLosses.at(-1)?.(),
  };
}

describe("startSolidSync", () => {
  test("places a solid above its target and hides it when tracking is lost", async () => {
    const { drawingStore, shown, addSolid } = createSync();

    addSolid();
    await Bun.sleep(0);
    drawingStore.hideDrawing("one");
    await Bun.sleep(0);

    expect(shown[0]?.[0]?.center.x).toBe(640);
    expect(shown[0]?.[0]?.center.y).toBeLessThan(360);
    expect(shown.at(-1)?.[0]?.isVisible).toBe(false);
  });

  test("disposes the stage and forgets the solid when drawings are cleared", async () => {
    const { drawingStore, solidStore, stage, addSolid } = createSync();

    addSolid();
    await Bun.sleep(0);
    drawingStore.clearDrawings();
    await Bun.sleep(0);

    expect(stage.disposedCount).toBe(1);
    expect(solidStore.listSolidIds()).toEqual([]);
  });

  test("removes solid drawings when the session ends", async () => {
    const { drawingStore, solidStore, addSolid } = createSync();

    addSolid();
    removeSolidDrawings({ drawingStore, solidStore });

    expect(drawingStore.getDrawings()).toEqual([]);
  });

  test("tries to create the stage again after a failure", async () => {
    const { drawingStore, shown, addSolid, readStageCount } = createSync(1);

    addSolid();
    await Bun.sleep(0);
    expect(drawingStore.getDrawings()).toEqual([]);

    addSolid();
    await Bun.sleep(0);

    expect(readStageCount()).toBe(2);
    expect(shown).not.toEqual([]);
  });

  test("builds a new stage when the context is lost", async () => {
    const { stage, shown, addSolid, readStageCount, loseContext } = createSync();

    addSolid();
    await Bun.sleep(0);
    loseContext();
    await Bun.sleep(0);

    expect(stage.disposedCount).toBe(1);
    expect(readStageCount()).toBe(2);
    expect(shown.length).toBeGreaterThan(1);
  });

  test("disposes the stage once when a model cannot be shown", async () => {
    const { drawingStore, stage, failures, addSolid } = createSync();
    failures.isShowBroken = true;

    addSolid();
    await Bun.sleep(0);

    expect(stage.disposedCount).toBe(1);
    expect(drawingStore.getDrawings()).toEqual([]);
  });

  test.each([
    [1_000, 0],
    [60_000, 1],
  ])("after four losses %d ms apart keeps %d solids", async (gapInMilliseconds, solidCount) => {
    const { drawingStore, clock, addSolid, loseContext } = createSync();
    addSolid();
    await Bun.sleep(0);

    for (let lossCount = 0; lossCount < 4; lossCount += 1) {
      clock.nowInMilliseconds += gapInMilliseconds;
      loseContext();
    }

    await Bun.sleep(0);

    expect(drawingStore.getDrawings()).toHaveLength(solidCount);
  });

  test("follows a target that grows when tracking scales its label", async () => {
    const { drawingStore, shown, addSolid } = createSync();

    addSolid();
    await Bun.sleep(0);

    const before = shown.at(-1)?.[0]?.sideInPixels ?? 0;
    const drawing = drawingStore.getDrawings()[0]?.drawing;

    if (drawing?.kind !== "label") {
      throw new Error("Expected a label");
    }

    drawingStore.updateDrawing({ ...drawing, scale: 1.3 });
    await Bun.sleep(0);

    expect(shown.at(-1)?.[0]?.sideInPixels).toBeCloseTo(before * 1.3, 5);
  });
});
