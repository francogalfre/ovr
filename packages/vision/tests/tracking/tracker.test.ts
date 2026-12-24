import { describe, expect, test } from "bun:test";

import type { Drawing } from "@ovr/contracts/overlay/drawing";
import { createDrawingStore } from "@ovr/drawing/overlay/store";
import { createFigureDrawing, createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { INITIAL_REGISTRATION_ID } from "@ovr/vision/tracking/limits";
import { POINT_RETRY_DELAY_IN_MILLISECONDS } from "@ovr/vision/tracking/limits";
import type { Relocation } from "@ovr/vision/tracking/schema";
import { startDrawingTracking } from "@ovr/vision/tracking/tracker";

import {
  createFakeScheduler,
  createFakeTrackingWorker,
  createFlatFrame,
} from "@ovr/vision/tests/tracking/fakes";

const REFERENCE = createFlatFrame(160, 120, 90);

function createTrackerHarness(relocation: Relocation | null = null) {
  const clock = { nowInMilliseconds: 0 };
  const drawingStore = createDrawingStore(() => clock.nowInMilliseconds);
  const worker = createFakeTrackingWorker();
  const scheduler = createFakeScheduler();
  const requestedIds: string[] = [];
  const captureCount = { total: 0 };
  const start = () =>
    startDrawingTracking({
      drawingStore,
      worker,
      captureFrame: () => {
        captureCount.total += 1;

        return createFlatFrame(160, 120, 120);
      },
      requestPoint: (drawing: Drawing) => {
        requestedIds.push(drawing.id);

        return Promise.resolve(relocation);
      },
      schedule: scheduler.schedule,
      nowInMilliseconds: () => clock.nowInMilliseconds,
    });

  function loseRing(): void {
    worker.emit({
      type: "tracked",
      updates: [
        {
          drawingId: "ring-1",
          drawing: createRingDrawing(),
          isVisible: false,
          registrationId: INITIAL_REGISTRATION_ID,
          matchedShare: 0,
        },
      ],
    });
  }

  return { clock, drawingStore, worker, scheduler, requestedIds, captureCount, start, loseRing };
}

describe("startDrawingTracking", () => {
  test("does no work while there is nothing that tracks", () => {
    const harness = createTrackerHarness();
    const sketch = { ...createFigureDrawing([]), id: "sketch", target: "a chair" };
    const stopTracking = harness.start();

    harness.scheduler.run();
    harness.drawingStore.addDrawing(sketch);
    harness.drawingStore.addDrawing(createRingDrawing());
    harness.scheduler.run();

    expect(harness.captureCount.total).toBe(0);
    expect(harness.worker.commands).toEqual([]);

    stopTracking();
  });

  test("registers an anchored drawing with its captured frame and unregisters removals", () => {
    const harness = createTrackerHarness();
    const stopTracking = harness.start();
    const drawing = createRingDrawing();

    harness.drawingStore.addDrawing(drawing, REFERENCE);
    harness.scheduler.run();
    harness.drawingStore.removeDrawing(drawing.id);

    expect(harness.worker.commands[0]).toEqual({
      type: "register",
      drawing,
      reference: REFERENCE,
      registrationId: INITIAL_REGISTRATION_ID,
    });
    expect(harness.worker.commands.map((command) => command.type)).toEqual([
      "register",
      "frame",
      "unregister",
    ]);

    stopTracking();
  });

  test("drops frames while the worker is busy", () => {
    const harness = createTrackerHarness();
    const stopTracking = harness.start();

    harness.drawingStore.addDrawing(createRingDrawing(), REFERENCE);
    harness.scheduler.run();
    harness.scheduler.run();
    harness.scheduler.run();

    expect(harness.captureCount.total).toBe(1);

    harness.worker.emit({ type: "tracked", updates: [] });
    harness.scheduler.run();

    expect(harness.captureCount.total).toBe(2);

    stopTracking();
  });

  test("keeps a new ink when the worker answers with the drawing it knew", () => {
    const harness = createTrackerHarness();
    const stopTracking = harness.start();
    const drawing = createRingDrawing();

    harness.drawingStore.addDrawing(drawing, REFERENCE);
    harness.drawingStore.recolorDrawing(drawing.id, "green");
    harness.worker.emit({
      type: "tracked",
      updates: [
        {
          drawingId: drawing.id,
          drawing,
          isVisible: true,
          registrationId: INITIAL_REGISTRATION_ID,
          matchedShare: 1,
        },
      ],
    });

    expect(harness.drawingStore.getDrawings()[0]?.drawing.color).toBe("green");

    stopTracking();
  });

  test("passes the matched share of the mark to the drawing store", () => {
    const harness = createTrackerHarness();
    const stopTracking = harness.start();
    const drawing = createRingDrawing();

    harness.drawingStore.addDrawing(drawing, REFERENCE);
    harness.worker.emit({
      type: "tracked",
      updates: [
        {
          drawingId: drawing.id,
          drawing,
          isVisible: true,
          registrationId: INITIAL_REGISTRATION_ID,
          matchedShare: 0.5,
        },
      ],
    });

    expect(harness.drawingStore.getDrawings()[0]?.matchedShare).toBe(0.5);

    stopTracking();
  });

  test("fades a lost mark, asks for it again and follows the new answer", async () => {
    const relocated = { ...createRingDrawing(), center: { x: 100, y: 200 } };
    const harness = createTrackerHarness({ drawing: relocated, reference: REFERENCE });
    const stopTracking = harness.start();

    harness.drawingStore.addDrawing(createRingDrawing(), REFERENCE);
    harness.loseRing();

    expect(harness.drawingStore.getDrawings()[0]?.isVisible).toBe(false);
    expect(harness.requestedIds).toEqual([]);

    harness.clock.nowInMilliseconds = POINT_RETRY_DELAY_IN_MILLISECONDS;
    harness.worker.emit({ type: "tracked", updates: [] });
    await Promise.resolve();

    expect(harness.requestedIds).toEqual(["ring-1"]);
    expect(harness.drawingStore.getDrawings()[0]?.isVisible).toBe(true);
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(relocated);
    expect(harness.worker.commands.at(-1)).toMatchObject({ drawing: relocated });

    stopTracking();
  });

  test("ignores a late answer when the mark was already found again", async () => {
    const relocated = { ...createRingDrawing(), center: { x: 100, y: 200 } };
    const recovered = { ...createRingDrawing(), center: { x: 700, y: 300 } };
    const harness = createTrackerHarness({ drawing: relocated, reference: REFERENCE });
    const stopTracking = harness.start();

    harness.drawingStore.addDrawing(createRingDrawing(), REFERENCE);
    harness.loseRing();
    harness.clock.nowInMilliseconds = POINT_RETRY_DELAY_IN_MILLISECONDS;
    harness.worker.emit({ type: "tracked", updates: [] });
    harness.worker.emit({
      type: "tracked",
      updates: [
        {
          drawingId: "ring-1",
          drawing: recovered,
          isVisible: true,
          registrationId: INITIAL_REGISTRATION_ID,
          matchedShare: 1,
        },
      ],
    });
    await Promise.resolve();

    expect(harness.requestedIds).toEqual(["ring-1"]);
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(recovered);

    stopTracking();
  });

  test("drops a kept mark that was lost when tracking stops", () => {
    const harness = createTrackerHarness();
    const stopTracking = harness.start();

    harness.drawingStore.addDrawing(createRingDrawing(), REFERENCE);
    harness.drawingStore.keepDrawing("ring-1");
    harness.loseRing();
    stopTracking();

    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("releases everything and drops anchored marks on teardown", () => {
    const harness = createTrackerHarness();
    const stopTracking = harness.start();
    const kept = { ...createRingDrawing(), id: "ring-2" };
    const figure = createFigureDrawing([]);

    harness.drawingStore.addDrawing(createRingDrawing(), REFERENCE);
    harness.drawingStore.addDrawing(kept, REFERENCE);
    harness.drawingStore.keepDrawing(kept.id);
    harness.drawingStore.addDrawing(figure);
    stopTracking();
    harness.drawingStore.addDrawing({ ...createRingDrawing(), id: "ring-3" }, REFERENCE);

    expect(harness.scheduler.stopCallCount).toBe(1);
    expect(harness.worker.isTerminated).toBe(true);
    expect(harness.worker.commands).toHaveLength(3);
    expect(harness.drawingStore.getDrawings().map((entry) => entry.drawing.id)).toEqual([
      "ring-2",
      "figure-1",
      "ring-3",
    ]);
  });
});
