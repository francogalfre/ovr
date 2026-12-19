import { describe, expect, test } from "bun:test";

import { createDrawingStore } from "@/overlay/store";
import { TRACKING_FRAME_INTERVAL_IN_MILLISECONDS } from "@/tracking/limits";
import { startDrawingTracking } from "@/tracking/tracker";

import { createRingDrawing } from "@tests/overlay/fakes";
import {
  createFakeScheduler,
  createFakeTrackingWorker,
  createFlatFrame,
} from "@tests/tracking/fakes";

describe("startDrawingTracking", () => {
  test("registers drawings, captures frames at up to fifteen frames per second, and unregisters removals", () => {
    const drawingStore = createDrawingStore(() => 0);
    const worker = createFakeTrackingWorker();
    const scheduler = createFakeScheduler();
    const drawing = createRingDrawing();

    drawingStore.addDrawing(drawing);

    const stopTracking = startDrawingTracking({
      drawingStore,
      worker,
      captureFrame: () => createFlatFrame(160, 120, 120),
      requestPoint: () => {},
      schedule: scheduler.schedule,
      nowInMilliseconds: () => 0,
    });

    expect(worker.commands[0]).toEqual({ type: "register", drawing });
    expect(scheduler.intervalInMilliseconds).toBe(TRACKING_FRAME_INTERVAL_IN_MILLISECONDS);

    scheduler.run();

    expect(worker.commands[1]?.type).toBe("frame");

    drawingStore.removeDrawing(drawing.id);

    expect(worker.commands[2]).toEqual({ type: "unregister", drawingId: drawing.id });

    stopTracking();

    expect(scheduler.stopCallCount).toBe(1);
    expect(worker.isTerminated).toBe(true);
  });

  test("hides a drawing below the threshold and asks the pointing endpoint at most once every two seconds", () => {
    const drawingStore = createDrawingStore(() => 0);
    const worker = createFakeTrackingWorker();
    const scheduler = createFakeScheduler();
    const drawing = createRingDrawing();
    const requestedDrawingIds: string[] = [];
    let nowInMilliseconds = 0;

    drawingStore.addDrawing(drawing);

    const stopTracking = startDrawingTracking({
      drawingStore,
      worker,
      captureFrame: () => null,
      requestPoint: (request) => requestedDrawingIds.push(request.drawingId),
      schedule: scheduler.schedule,
      nowInMilliseconds: () => nowInMilliseconds,
    });

    worker.emit({
      type: "tracked",
      updates: [{ drawingId: drawing.id, drawing, isVisible: false }],
    });

    expect(drawingStore.getDrawings()[0]?.isVisible).toBe(false);
    expect(requestedDrawingIds).toEqual(["ring-1"]);

    nowInMilliseconds = 1000;
    worker.emit({
      type: "tracked",
      updates: [{ drawingId: drawing.id, drawing, isVisible: false }],
    });

    expect(requestedDrawingIds).toEqual(["ring-1"]);

    nowInMilliseconds = 2000;
    worker.emit({
      type: "tracked",
      updates: [{ drawingId: drawing.id, drawing, isVisible: false }],
    });

    expect(requestedDrawingIds).toEqual(["ring-1", "ring-1"]);

    stopTracking();
  });

  test("shows and moves a drawing when tracking recovers", () => {
    const drawingStore = createDrawingStore(() => 0);
    const worker = createFakeTrackingWorker();
    const scheduler = createFakeScheduler();
    const drawing = createRingDrawing();
    const movedDrawing = { ...drawing, center: { x: 520, y: 480 } };

    drawingStore.addDrawing(drawing);

    const stopTracking = startDrawingTracking({
      drawingStore,
      worker,
      captureFrame: () => null,
      requestPoint: () => {},
      schedule: scheduler.schedule,
      nowInMilliseconds: () => 0,
    });

    worker.emit({
      type: "tracked",
      updates: [{ drawingId: drawing.id, drawing: movedDrawing, isVisible: true }],
    });

    expect(drawingStore.getDrawings()[0]?.isVisible).toBe(true);
    expect(drawingStore.getDrawings()[0]?.drawing).toEqual(movedDrawing);

    stopTracking();
  });
});
