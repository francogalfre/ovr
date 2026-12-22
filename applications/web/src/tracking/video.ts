import { createVideoFrameCapture } from "@/tracking/capture";
import type { VideoTrackingRequest } from "@/tracking/schema";
import { scheduleRepeatingTask } from "@/tracking/timer";
import { startDrawingTracking } from "@/tracking/tracker";

export function startVideoTracking(request: VideoTrackingRequest): () => void {
  const captureCanvas = document.createElement("canvas");

  return startDrawingTracking({
    drawingStore: request.drawingStore,
    worker: new Worker(new URL("@/tracking/worker.ts", import.meta.url), { type: "module" }),
    captureFrame: createVideoFrameCapture(request.videoElement, captureCanvas),
    requestPoint: request.requestPoint,
    schedule: scheduleRepeatingTask,
    nowInMilliseconds: () => performance.now(),
  });
}
