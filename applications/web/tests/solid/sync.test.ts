import { describe, expect, test } from "bun:test";
import { Group } from "three";

import { createDrawingStore } from "@/overlay/store";
import type { SolidPlacement, Stage } from "@/solid/schema";
import { createSolidStore } from "@/solid/store";
import { removeSolidDrawings, startSolidSync } from "@/solid/sync";

const SIZE = { width: 1280, height: 720 };

function createSync(failingStageCount = 0) {
  const drawingStore = createDrawingStore(() => 0);
  const solidStore = createSolidStore();
  const shown: (readonly SolidPlacement[])[] = [];
  const stage: Stage & { disposedCount: number } = {
    disposedCount: 0,
    show: (placements) => shown.push(placements),
    dispose: () => {
      stage.disposedCount += 1;
    },
  };
  let stageCount = 0;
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
});
