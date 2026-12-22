import type { Drawing } from "@ovr/contracts/overlay/drawing";
import { TRACKING_FRAME_INTERVAL_IN_MILLISECONDS } from "@/tracking/limits";
import { createPointRetry } from "@/tracking/retry";
import type {
  TrackingRuntime,
  TrackingSessionRequest,
  TrackingWorkerResponse,
} from "@/tracking/schema";

function registerDrawing(runtime: TrackingRuntime, drawing: Drawing): void {
  runtime.drawingsById.set(drawing.id, drawing);
  runtime.worker.postMessage({ type: "register", drawing }, {});
}

function unregisterDrawing(runtime: TrackingRuntime, drawingId: string): void {
  runtime.drawingsById.delete(drawingId);
  runtime.pointRetry.forgetDrawing(drawingId);
  runtime.worker.postMessage({ type: "unregister", drawingId }, {});
}

function syncDrawings(runtime: TrackingRuntime): void {
  const entries = runtime.drawingStore.getDrawings();
  const currentIds = new Set(entries.map((entry) => entry.drawing.id));

  for (const drawingId of runtime.drawingsById.keys()) {
    if (!currentIds.has(drawingId)) {
      unregisterDrawing(runtime, drawingId);
    }
  }

  for (const entry of entries) {
    if (!runtime.drawingsById.has(entry.drawing.id)) {
      registerDrawing(runtime, entry.drawing);
      continue;
    }

    runtime.drawingsById.set(entry.drawing.id, entry.drawing);
  }
}

function handleWorkerMessage(
  runtime: TrackingRuntime,
  event: MessageEvent<TrackingWorkerResponse>,
): void {
  const response = event.data;

  if (response.type !== "tracked") {
    return;
  }

  for (const update of response.updates) {
    if (update.isVisible) {
      runtime.drawingsById.set(update.drawingId, update.drawing);
      runtime.drawingStore.updateDrawing(update.drawing);
      continue;
    }

    runtime.drawingStore.hideDrawing(update.drawingId);

    const drawing = runtime.drawingsById.get(update.drawingId);

    if (drawing !== undefined) {
      runtime.pointRetry.requestIfAllowed(drawing);
    }
  }
}

function captureAndSendFrame(runtime: TrackingRuntime): void {
  const frame = runtime.captureFrame();

  if (frame === null) {
    return;
  }

  runtime.worker.postMessage({ type: "frame", frame }, { transfer: [frame.pixels.buffer] });
}

export function startDrawingTracking(request: TrackingSessionRequest): () => void {
  const runtime: TrackingRuntime = {
    ...request,
    drawingsById: new Map(),
    pointRetry: createPointRetry({
      requestPoint: request.requestPoint,
      nowInMilliseconds: request.nowInMilliseconds,
    }),
  };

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
    stopSchedule();
    unsubscribe();
    request.worker.removeEventListener("message", handleMessage);
    request.worker.terminate();
  };
}
