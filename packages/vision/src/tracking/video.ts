import { createVideoFrameCapture } from "@ovr/vision/tracking/capture";
import type { VideoTrackingRequest } from "@ovr/vision/tracking/schema";
import { scheduleRepeatingTask } from "@ovr/vision/tracking/timer";
import { startDrawingTracking } from "@ovr/vision/tracking/tracker";

export function startVideoTracking(request: VideoTrackingRequest): () => void {
  const captureFrame = createVideoFrameCapture(
    request.videoElement,
    document.createElement("canvas"),
  );

  return startDrawingTracking({
    drawingStore: request.drawingStore,
    worker: new Worker(new URL("@ovr/vision/tracking/worker", import.meta.url), { type: "module" }),
    captureFrame,
    requestPoint: request.requestPoint,
    schedule: scheduleRepeatingTask,
    nowInMilliseconds: () => performance.now(),
  });
}
