import { createTrackingEngine } from "@ovr/vision/tracking/engine";
import type { TrackingWorkerCommand, TrackingWorkerResponse } from "@ovr/vision/tracking/schema";

const trackingEngine = createTrackingEngine(() => performance.now());

function handleWorkerMessage(event: MessageEvent<TrackingWorkerCommand>): void {
  const command = event.data;

  if (command.type === "register") {
    trackingEngine.addDrawing(command.drawing, command.reference, command.registrationId);
    return;
  }

  if (command.type === "unregister") {
    trackingEngine.removeDrawing(command.drawingId);
    return;
  }

  const updates = trackingEngine.processFrame(command.frame);
  const response: TrackingWorkerResponse = { type: "tracked", updates };

  self.postMessage(response, {});
}

self.addEventListener("message", handleWorkerMessage);
