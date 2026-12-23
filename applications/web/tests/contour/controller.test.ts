import { describe, expect, test } from "bun:test";

import type { BoxDrawing, Drawing, OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { Coordinates } from "@ovr/contracts/point/schema";

import { createOutlineCorrection } from "@/contour/controller";
import { CORRECTION_STEADY_IN_MILLISECONDS } from "@/contour/limits";
import type { OutlineCutter, OutlineTarget } from "@/contour/schema";
import { createDrawingStore } from "@/overlay/store";

import { createFakeScheduler } from "@tests/tracking/fakes";

const OUTLINE: OutlineDrawing = {
  id: "call-1-outline-1",
  kind: "outline",
  style: "normal",
  target: "mug",
  color: "blue",
  text: "Mug",
  points: [
    { x: 200, y: 200 },
    { x: 800, y: 200 },
    { x: 800, y: 800 },
    { x: 200, y: 800 },
  ],
};

const DOUBTFUL_BOX: BoxDrawing = {
  id: "call-1-outline-1",
  kind: "box",
  style: "normal",
  target: "mug",
  color: "yellow",
  text: "Mug",
  box: { x: 200, y: 200, width: 600, height: 600 },
  canBecomeOutline: true,
};

const NEW_OUTLINE: Coordinates[] = [
  [220, 220],
  [220, 780],
  [780, 780],
  [780, 220],
];

const REFERENCE: ReferenceFrame = {
  width: 2,
  height: 1,
  pixels: Uint8Array.from([10, 20]),
};

function createView(values: readonly number[]): ReferenceFrame {
  return { width: values.length, height: 1, pixels: Uint8Array.from(values) };
}

async function flush(): Promise<void> {
  await Bun.sleep(0);
}

async function answerNothing(): Promise<(Coordinates[] | null)[]> {
  return [null];
}

function createHarness(initial: Drawing | null = null) {
  const clock = { nowInMilliseconds: 0 };
  const drawingStore = createDrawingStore(() => clock.nowInMilliseconds);
  const scheduler = createFakeScheduler();
  const views = { current: createView([100, 100, 100]) };
  const capturedImages: string[] = [];
  const targets: OutlineTarget[] = [];
  let captureFrameCount = 0;
  let cut: OutlineCutter = answerNothing;
  const controller = createOutlineCorrection({
    drawingStore,
    cut: (image, receivedTargets) => {
      capturedImages.push(image);
      targets.push(...receivedTargets);

      return cut(image, receivedTargets);
    },
    captureView: () => views.current,
    captureFrame: async () => {
      captureFrameCount += 1;

      return { image: "frame", reference: REFERENCE };
    },
    schedule: scheduler.schedule,
    nowInMilliseconds: () => clock.nowInMilliseconds,
  });

  if (initial !== null) {
    drawingStore.addDrawing(initial);
  }

  return {
    clock,
    drawingStore,
    scheduler,
    views,
    capturedImages,
    targets,
    controller,
    captureFrameCount: () => captureFrameCount,
    setCut: (nextCut: OutlineCutter) => {
      cut = nextCut;
    },
    async tick(nowInMilliseconds: number): Promise<void> {
      clock.nowInMilliseconds = nowInMilliseconds;
      scheduler.run();
      await flush();
    },
  };
}

describe("createOutlineCorrection", () => {
  test("does nothing until a correctable mark exists and stops when it is gone", () => {
    const harness = createHarness();

    expect(harness.scheduler.task).toBeNull();

    harness.drawingStore.addDrawing({
      id: "ring-1",
      kind: "ring",
      style: "normal",
      target: "spoon",
      center: { x: 500, y: 500 },
    });

    expect(harness.scheduler.task).toBeNull();

    harness.drawingStore.addDrawing(OUTLINE);
    expect(harness.scheduler.task).not.toBeNull();

    harness.drawingStore.removeDrawing(OUTLINE.id);
    expect(harness.scheduler.task).toBeNull();
    expect(harness.scheduler.stopCallCount).toBe(1);

    harness.controller.stop();
  });

  test("corrects a steady outline once, keeps its ink and lifetime, and stops sampling", async () => {
    const harness = createHarness();
    harness.clock.nowInMilliseconds = 100;
    harness.drawingStore.addDrawing(OUTLINE);
    harness.setCut(async () => [NEW_OUTLINE]);
    await harness.tick(100);
    await harness.tick(100 + CORRECTION_STEADY_IN_MILLISECONDS - 1);
    expect(harness.captureFrameCount()).toBe(0);
    await harness.tick(100 + CORRECTION_STEADY_IN_MILLISECONDS);

    expect(harness.captureFrameCount()).toBe(1);
    expect(harness.capturedImages).toEqual(["frame"]);
    expect(harness.targets[0]?.box).toEqual([200, 200, 800, 800]);
    expect(harness.targets[0]?.seed?.[0]).toEqual([200, 200]);
    expect(harness.scheduler.task).toBeNull();

    const entry = harness.drawingStore.getDrawings()[0];

    expect(entry?.drawing).toMatchObject({
      id: OUTLINE.id,
      kind: "outline",
      color: "blue",
      text: "Mug",
      points: [
        { x: 220, y: 220 },
        { x: 780, y: 220 },
        { x: 780, y: 780 },
        { x: 220, y: 780 },
      ],
    });
    expect(entry?.createdAtInMilliseconds).toBe(100);
    expect(entry?.morph?.points).toEqual(OUTLINE.points);
    expect(harness.drawingStore.takeReference(OUTLINE.id)).toEqual(REFERENCE);

    harness.controller.stop();
    expect(harness.scheduler.stopCallCount).toBe(1);
  });

  test("waits for a steady view and never asks while the camera moves", async () => {
    const harness = createHarness(OUTLINE);

    harness.setCut(async () => [NEW_OUTLINE]);
    await harness.tick(100);
    harness.views.current = createView([100, 100, 80]);
    await harness.tick(250);
    harness.views.current = createView([90, 80, 80]);
    await harness.tick(400);
    await harness.tick(700);

    expect(harness.captureFrameCount()).toBe(0);

    harness.views.current = createView([90, 80, 80]);
    await harness.tick(1300);

    expect(harness.captureFrameCount()).toBe(1);
    harness.controller.stop();
  });

  test("turns a doubtful box into an outline with its ink and text", async () => {
    const harness = createHarness(DOUBTFUL_BOX);

    harness.setCut(async () => [NEW_OUTLINE]);
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS);

    expect(harness.targets[0]?.isBoxSeed).toBe(true);
    expect(harness.targets[0]?.seed).toEqual([
      [200, 200],
      [200, 800],
      [800, 800],
      [800, 200],
    ]);
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({
      id: DOUBTFUL_BOX.id,
      kind: "outline",
      color: "yellow",
      text: "Mug",
    });
    harness.controller.stop();
  });

  test("retries only after movement and stops after the maximum attempts", async () => {
    const harness = createHarness(OUTLINE);

    harness.setCut(async () => [null]);
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS);
    expect(harness.captureFrameCount()).toBe(1);

    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS * 4);
    expect(harness.captureFrameCount()).toBe(1);

    const retryAfterMove = async (value: number): Promise<void> => {
      harness.views.current = createView([value, value, value]);
      await harness.tick(harness.clock.nowInMilliseconds + 1);
      await harness.tick(harness.clock.nowInMilliseconds + CORRECTION_STEADY_IN_MILLISECONDS);
    };

    await retryAfterMove(50);
    await retryAfterMove(60);
    await retryAfterMove(70);

    expect(harness.captureFrameCount()).toBe(3);
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(OUTLINE);
    expect(harness.scheduler.task).toBeNull();
    harness.controller.stop();
  });

  test("ignores an answer after the mark was removed or the controller stopped", async () => {
    const cutReleases: ((outlines: (Coordinates[] | null)[]) => void)[] = [];
    const harness = createHarness(OUTLINE);

    harness.setCut(
      () =>
        new Promise((resolve) => {
          cutReleases.push(resolve);
        }),
    );
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS);
    harness.drawingStore.removeDrawing(OUTLINE.id);
    cutReleases[0]?.([NEW_OUTLINE]);
    await flush();

    expect(harness.drawingStore.getDrawings()).toEqual([]);

    harness.drawingStore.addDrawing(OUTLINE);
    await harness.tick(harness.clock.nowInMilliseconds + CORRECTION_STEADY_IN_MILLISECONDS + 1);
    await harness.tick(harness.clock.nowInMilliseconds + CORRECTION_STEADY_IN_MILLISECONDS);
    harness.controller.stop();
    cutReleases[1]?.([NEW_OUTLINE]);
    await flush();

    expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(OUTLINE);
  });
});
