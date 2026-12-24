import { expect, test } from "bun:test";

import type { Drawing } from "@ovr/contracts/overlay/drawing";
import { createDrawingStore } from "@ovr/drawing/overlay/store";

import { INITIAL_REGISTRATION_ID } from "@ovr/vision/tracking/limits";
import { startDrawingTracking } from "@ovr/vision/tracking/tracker";

import {
  createFakeScheduler,
  createFakeTrackingWorker,
  createFlatFrame,
} from "@ovr/vision/tests/tracking/fakes";

const REFERENCE = createFlatFrame(160, 120, 90);

function createHarness() {
  const drawingStore = createDrawingStore(() => 0);
  const worker = createFakeTrackingWorker();
  const scheduler = createFakeScheduler();
  const stopTracking = startDrawingTracking({
    drawingStore,
    worker,
    captureFrame: () => createFlatFrame(160, 120, 120),
    requestPoint: () => Promise.resolve(null),
    schedule: scheduler.schedule,
    nowInMilliseconds: () => 0,
  });

  return { drawingStore, worker, stopTracking };
}

test("registers again when an outline is replaced and ignores the old registration", () => {
  const harness = createHarness();
  const newReference = createFlatFrame(160, 120, 80);
  const original: Drawing = {
    id: "outline-1",
    kind: "outline",
    style: "normal",
    target: "mug",
    points: [
      { x: 200, y: 200 },
      { x: 400, y: 200 },
      { x: 400, y: 400 },
    ],
  };
  const replaced: Drawing = {
    ...original,
    points: [
      { x: 220, y: 220 },
      { x: 420, y: 220 },
      { x: 420, y: 420 },
    ],
  };
  const stale: Drawing = {
    ...original,
    points: [
      { x: 10, y: 10 },
      { x: 20, y: 10 },
      { x: 20, y: 20 },
    ],
  };

  harness.drawingStore.addDrawing(original, REFERENCE);
  harness.drawingStore.addDrawing(replaced, newReference);

  expect(harness.worker.commands).toMatchObject([
    {
      type: "register",
      drawing: original,
      reference: REFERENCE,
      registrationId: INITIAL_REGISTRATION_ID,
    },
    {
      type: "register",
      drawing: replaced,
      reference: newReference,
      registrationId: INITIAL_REGISTRATION_ID + 1,
    },
  ]);

  harness.worker.emit({
    type: "tracked",
    updates: [
      {
        drawingId: "outline-1",
        drawing: stale,
        isVisible: false,
        registrationId: INITIAL_REGISTRATION_ID,
        matchedShare: 0,
      },
    ],
  });

  expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(replaced);
  expect(harness.drawingStore.getDrawings()[0]?.isVisible).toBe(true);

  harness.worker.emit({
    type: "tracked",
    updates: [
      {
        drawingId: "outline-1",
        drawing: stale,
        isVisible: true,
        registrationId: INITIAL_REGISTRATION_ID + 1,
        matchedShare: 1,
      },
    ],
  });

  expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual(stale);

  harness.stopTracking();
});
