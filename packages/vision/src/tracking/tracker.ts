import type { Drawing } from "@ovr/contracts/overlay/drawing";

import { doesDrawingTrack } from "@ovr/vision/tracking/eligibility";
import {
  INITIAL_REGISTRATION_ID,
  TRACKING_FRAME_INTERVAL_IN_MILLISECONDS,
} from "@ovr/vision/tracking/limits";
import { createPointRetry } from "@ovr/vision/tracking/retry";
import type {
  GrayFrame,
  TrackingRuntime,
  TrackingSessionRequest,
  TrackingUpdate,
  TrackingWorkerResponse,
} from "@ovr/vision/tracking/schema";

function registerAnchoredDrawing(
  runtime: TrackingRuntime,
  drawing: Drawing,
  reference: GrayFrame | null,
): void {
  if (!doesDrawingTrack(drawing)) {
    return;
  }

  const registrationId = runtime.nextRegistrationId;

  runtime.nextRegistrationId += 1;
  runtime.trackedIds.add(drawing.id);
  runtime.registrationById.set(drawing.id, registrationId);
  runtime.lostIds.delete(drawing.id);
  runtime.pointRetry.forgetLoss(drawing.id);
  runtime.worker.postMessage({ type: "register", drawing, reference, registrationId }, {});
}

function addSeenDrawing(runtime: TrackingRuntime, drawing: Drawing, reference: GrayFrame | null) {
  const isAnchored = drawing.kind === "figure" || reference !== null;

  if (isAnchored) {
    registerAnchoredDrawing(runtime, drawing, reference);
  }
}

function forgetDrawing(runtime: TrackingRuntime, drawingId: string): void {
  runtime.drawingsById.delete(drawingId);
  runtime.lostIds.delete(drawingId);
  runtime.registrationById.delete(drawingId);
  runtime.pointRetry.forgetDrawing(drawingId);

  if (runtime.trackedIds.delete(drawingId)) {
    runtime.worker.postMessage({ type: "unregister", drawingId }, {});
  }
}

function syncDrawings(runtime: TrackingRuntime): void {
  const entries = runtime.drawingStore.getDrawings();
  const currentIds = new Set(entries.map((entry) => entry.drawing.id));

  for (const drawingId of runtime.drawingsById.keys()) {
    if (!currentIds.has(drawingId)) {
      forgetDrawing(runtime, drawingId);
    }
  }

  for (const { drawing } of entries) {
    const isNew = !runtime.drawingsById.has(drawing.id);

    runtime.drawingsById.set(drawing.id, drawing);
    const reference = runtime.drawingStore.takeReference(drawing.id);

    if (isNew) {
      addSeenDrawing(runtime, drawing, reference);
      continue;
    }

    if (reference !== null) {
      registerAnchoredDrawing(runtime, drawing, reference);
    }
  }
}

function moveStoredDrawing(
  runtime: TrackingRuntime,
  drawing: Drawing,
  matchedShare?: number,
): void {
  const color = runtime.drawingsById.get(drawing.id)?.color;

  runtime.drawingStore.updateDrawing(
    color === undefined ? drawing : { ...drawing, color },
    matchedShare,
  );
}

function isCurrentRegistration(runtime: TrackingRuntime, update: TrackingUpdate): boolean {
  return runtime.registrationById.get(update.drawingId) === update.registrationId;
}

function applyUpdate(runtime: TrackingRuntime, update: TrackingUpdate): void {
  if (!isCurrentRegistration(runtime, update) || !runtime.trackedIds.has(update.drawingId)) {
    return;
  }

  if (!update.isVisible) {
    runtime.lostIds.add(update.drawingId);
    runtime.drawingStore.hideDrawing(update.drawingId);
    return;
  }

  runtime.lostIds.delete(update.drawingId);
  runtime.pointRetry.forgetLoss(update.drawingId);
  moveStoredDrawing(runtime, update.drawing, update.matchedShare);
}

function handleWorkerMessage(
  runtime: TrackingRuntime,
  event: MessageEvent<TrackingWorkerResponse>,
): void {
  runtime.isFrameInFlight = false;

  for (const update of event.data.updates) {
    applyUpdate(runtime, update);
  }

  for (const drawingId of runtime.lostIds) {
    const drawing = runtime.drawingsById.get(drawingId);

    if (drawing !== undefined) {
      runtime.pointRetry.considerLostDrawing(drawing);
    }
  }
}

async function relocateDrawing(runtime: TrackingRuntime, drawing: Drawing): Promise<void> {
  const relocation = await runtime.requestPoint(drawing);

  if (relocation === null || runtime.isStopped || !runtime.lostIds.has(drawing.id)) {
    return;
  }

  runtime.lostIds.delete(drawing.id);
  runtime.pointRetry.forgetLoss(drawing.id);
  registerAnchoredDrawing(runtime, relocation.drawing, relocation.reference);
  moveStoredDrawing(runtime, relocation.drawing, 1);
}

function captureAndSendFrame(runtime: TrackingRuntime): void {
  if (runtime.isFrameInFlight || runtime.trackedIds.size === 0) {
    return;
  }

  const frame = runtime.captureFrame();

  if (frame === null) {
    return;
  }

  runtime.isFrameInFlight = true;
  runtime.worker.postMessage({ type: "frame", frame }, { transfer: [frame.pixels.buffer] });
}

function releaseAnchoredMarks(runtime: TrackingRuntime): void {
  for (const { drawing, expiresAtInMilliseconds } of runtime.drawingStore.getDrawings()) {
    const isKeptInPlace = expiresAtInMilliseconds === null && !runtime.lostIds.has(drawing.id);

    if (drawing.kind === "figure" || !runtime.trackedIds.has(drawing.id) || isKeptInPlace) {
      continue;
    }

    runtime.drawingStore.removeDrawing(drawing.id);
  }
}

function createRuntime(request: TrackingSessionRequest): TrackingRuntime {
  const runtime: TrackingRuntime = {
    ...request,
    drawingsById: new Map(),
    trackedIds: new Set(),
    lostIds: new Set(),
    registrationById: new Map(),
    nextRegistrationId: INITIAL_REGISTRATION_ID,
    isFrameInFlight: false,
    isStopped: false,
    pointRetry: createPointRetry({
      requestPoint: (drawing) => relocateDrawing(runtime, drawing),
      nowInMilliseconds: request.nowInMilliseconds,
    }),
  };

  return runtime;
}

export function startDrawingTracking(request: TrackingSessionRequest): () => void {
  const runtime = createRuntime(request);

  syncDrawings(runtime);

  const unsubscribe = request.drawingStore.subscribe(() => syncDrawings(runtime));
  const handleMessage = (event: MessageEvent<TrackingWorkerResponse>): void =>
    handleWorkerMessage(runtime, event);

  request.worker.addEventListener("message", handleMessage);

  const stopSchedule = request.schedule(
    () => captureAndSendFrame(runtime),
    TRACKING_FRAME_INTERVAL_IN_MILLISECONDS,
  );

  return function stopDrawingTracking(): void {
    runtime.isStopped = true;
    stopSchedule();
    unsubscribe();
    request.worker.removeEventListener("message", handleMessage);
    request.worker.terminate();
    releaseAnchoredMarks(runtime);
  };
}
