import { describe, expect, test } from "bun:test";

import {
  CORRECTION_MODEL_RETRY_IN_MILLISECONDS,
  CORRECTION_STEADY_IN_MILLISECONDS,
  OUTLINE_DEADLINE_IN_MILLISECONDS,
} from "@ovr/vision/contour/limits";

import { createHarness, NEW_OUTLINE, OUTLINE } from "@ovr/vision/tests/contour/harness";

describe("correction attempts", () => {
  test("uses a winning correction longer than the first cut deadline and ends corrections", async () => {
    const harness = createHarness(OUTLINE);

    harness.setCorrect(async () => {
      harness.clock.nowInMilliseconds += OUTLINE_DEADLINE_IN_MILLISECONDS + 1;

      return { kind: "outline", outline: NEW_OUTLINE };
    });
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS);

    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({
      kind: "outline",
      points: [
        { x: 220, y: 220 },
        { x: 780, y: 220 },
        { x: 780, y: 780 },
        { x: 220, y: 780 },
      ],
    });
    expect(harness.scheduler.task).toBeNull();

    harness.drawingStore.addDrawing({ ...OUTLINE, id: "call-1-outline-2" });

    expect(harness.scheduler.task).toBeNull();
    harness.controller.stop();
  });

  test("does not count tries before the model is ready and pauses between them", async () => {
    const harness = createHarness(OUTLINE);
    let correctCallCount = 0;

    harness.setCorrect(async () => {
      correctCallCount += 1;

      return correctCallCount <= 4
        ? { kind: "pending" }
        : { kind: "outline", outline: NEW_OUTLINE };
    });
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS);
    expect(harness.captureFrameCount()).toBe(1);
    expect(correctCallCount).toBe(1);

    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS + 100);
    await harness.tick(
      CORRECTION_STEADY_IN_MILLISECONDS + CORRECTION_MODEL_RETRY_IN_MILLISECONDS - 1,
    );
    expect(harness.captureFrameCount()).toBe(1);
    expect(harness.scheduler.task).not.toBeNull();

    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS + CORRECTION_MODEL_RETRY_IN_MILLISECONDS);
    expect(harness.captureFrameCount()).toBe(2);

    await harness.tick(
      CORRECTION_STEADY_IN_MILLISECONDS + CORRECTION_MODEL_RETRY_IN_MILLISECONDS * 2,
    );
    await harness.tick(
      CORRECTION_STEADY_IN_MILLISECONDS + CORRECTION_MODEL_RETRY_IN_MILLISECONDS * 3,
    );
    await harness.tick(
      CORRECTION_STEADY_IN_MILLISECONDS + CORRECTION_MODEL_RETRY_IN_MILLISECONDS * 4,
    );

    expect(correctCallCount).toBe(5);
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({ kind: "outline" });
    expect(harness.scheduler.task).toBeNull();
    harness.controller.stop();
  });

  test("stops sampling when a correction reports that the model stopped", async () => {
    const harness = createHarness(OUTLINE);

    harness.setCorrect(async () => ({ kind: "stopped" }));
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS);

    expect(harness.captureFrameCount()).toBe(1);
    expect(harness.scheduler.task).toBeNull();
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(OUTLINE);

    harness.drawingStore.addDrawing({ ...OUTLINE, id: "call-1-outline-2" });

    expect(harness.scheduler.task).toBeNull();
    harness.controller.stop();
  });

  test("stops sampling when corrections become unavailable while waiting", async () => {
    const harness = createHarness(OUTLINE);

    harness.setCorrect(async () => ({ kind: "pending" }));
    await harness.tick(0);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS);
    expect(harness.scheduler.task).not.toBeNull();

    harness.setCorrectionAvailable(false);
    await harness.tick(CORRECTION_STEADY_IN_MILLISECONDS + 100);

    expect(harness.scheduler.task).toBeNull();
    expect(harness.captureFrameCount()).toBe(1);
    harness.controller.stop();
  });
});
