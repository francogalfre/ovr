import type { OverlayCapture } from "@ovr/drawing/overlay/schema";

import { capture } from "@/camera/capture";

const CAMERA_OFF_MESSAGE =
  "The camera is off, so objects cannot be marked. Ask the user to turn it on, or use shapes or sketch.";

export function createBrowserCameraCapture(videoElement: HTMLVideoElement | null): OverlayCapture {
  return async function captureCameraFrame(widthInPixels) {
    if (videoElement === null || videoElement.videoWidth === 0 || document.hidden) {
      throw new Error(CAMERA_OFF_MESSAGE);
    }

    return capture(widthInPixels, {
      createBitmap: () => createImageBitmap(videoElement),
      createCanvas: () => document.createElement("canvas"),
    });
  };
}
