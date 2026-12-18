import { createVideoFrameCapture } from "@/tracking/capture";
import type { TrackingSessionRequest, VideoTrackingRequest } from "@/tracking/schema";
import { scheduleRepeatingTask } from "@/tracking/timer";
import { startDrawingTracking } from "@/tracking/tracker";

export function startVideoTracking(request: VideoTrackingRequest): () => void {
  const captureCanvas = document.createElement("canvas");
  const captureFrame = createVideoFrameCapture(request.videoElement, captureCanvas);
  const worker = new Worker(new URL("@/tracking/worker.ts", import.meta.url), {
    type: "module",
  });
  const sessionRequest: TrackingSessionRequest = {
    drawingStore: request.drawingStore,
    worker,
    captureFrame,
    requestPoint: request.requestPoint,
    schedule: scheduleRepeatingTask,
    nowInMilliseconds: () => performance.now(),
  };

  return startDrawingTracking(sessionRequest);
}
