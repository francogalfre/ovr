import { describe, expect, test } from "bun:test";

import { CORRECTION_STEADY_IN_MILLISECONDS } from "@ovr/vision/contour/limits";
import type { CorrectionResult } from "@ovr/vision/contour/schema";

import {
  createHarness,
  createView,
  DOUBTFUL_BOX,
  flush,
  NEW_OUTLINE,
  OUTLINE,
  REFERENCE,
} from "@ovr/vision/tests/contour/harness";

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
    harness.setCorrect(async () => ({ kind: "outline", outline: NEW_OUTLINE }));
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

    harness.setCorrect(async () => ({ kind: "outline", outline: NEW_OUTLINE }));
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

    harness.setCorrect(async () => ({ kind: "outline", outline: NEW_OUTLINE }));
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

    harness.setCorrect(async () => ({ kind: "unchanged" }));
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

  test("waits while patches are covered and runs again when they return", async () => {
    const harness = createHarness(OUTLINE);

    harness.setCorrect(async () => ({ kind: "outline", outline: NEW_OUTLINE }));
    harness.drawingStore.updateDrawing(OUTLINE, 0.5);
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS * 4);

    expect(harness.captureFrameCount()).toBe(0);
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(OUTLINE);

    harness.drawingStore.updateDrawing(OUTLINE, 0.8);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS * 4 + 1);

    expect(harness.captureFrameCount()).toBe(1);
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({ kind: "outline" });
    harness.controller.stop();
  });

  test("does not count covered ticks as correction attempts", async () => {
    const harness = createHarness(OUTLINE);

    harness.setCorrect(async () => ({ kind: "unchanged" }));
    harness.drawingStore.updateDrawing(OUTLINE, 0.5);
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS * 4);
    harness.drawingStore.updateDrawing(OUTLINE, 1);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS * 4 + 1);

    expect(harness.captureFrameCount()).toBe(1);

    const retryAfterMove = async (value: number): Promise<void> => {
      harness.views.current = createView([value, value, value]);
      await harness.tick(harness.clock.nowInMilliseconds + 1);
      await harness.tick(harness.clock.nowInMilliseconds + CORRECTION_STEADY_IN_MILLISECONDS);
    };

    await retryAfterMove(50);
    await retryAfterMove(60);

    expect(harness.captureFrameCount()).toBe(3);
    harness.controller.stop();
  });

  test("ignores an answer after the mark was removed or the controller stopped", async () => {
    const answers: ((result: CorrectionResult) => void)[] = [];
    const harness = createHarness(OUTLINE);

    harness.setCorrect(
      () =>
        new Promise((resolve) => {
          answers.push(resolve);
        }),
    );
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS);
    harness.drawingStore.removeDrawing(OUTLINE.id);
    answers[0]?.({ kind: "outline", outline: NEW_OUTLINE });
    await flush();

    expect(harness.drawingStore.getDrawings()).toEqual([]);

    harness.drawingStore.addDrawing(OUTLINE);
    await harness.tick(harness.clock.nowInMilliseconds + CORRECTION_STEADY_IN_MILLISECONDS + 1);
    await harness.tick(harness.clock.nowInMilliseconds + CORRECTION_STEADY_IN_MILLISECONDS);
    harness.controller.stop();
    answers[1]?.({ kind: "outline", outline: NEW_OUTLINE });
    await flush();

    expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(OUTLINE);
  });
});
