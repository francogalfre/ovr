import { describe, expect, test } from "bun:test";

import { createDrawingStore } from "@/overlay/store";
import type { SolidPlacement, Stage } from "@/solid/schema";
import { createSolidStore } from "@/solid/store";
import { removeSolidDrawings, startSolidSync } from "@/solid/sync";

const SIZE = { width: 1280, height: 720 };

function createSync() {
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
  const sync = startSolidSync({
    drawingStore,
    solidStore,
    readCanvasSize: () => SIZE,
    readVideoSize: () => SIZE,
    isMirrored: false,
    createStage: async () => stage,
    reportFailure: () => {},
  });

  function addSolid(): void {
    solidStore.addSolid("one", {
      source: { kind: "model", path: "food/tomato" },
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

  return { drawingStore, solidStore, shown, stage, sync, addSolid };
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
});
