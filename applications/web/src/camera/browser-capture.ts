import { capture } from "@/camera/capture";
import type { OverlayCapture } from "@/overlay/schema";

export function createBrowserCameraCapture(videoElement: HTMLVideoElement | null): OverlayCapture {
  return async function captureCameraFrame(widthInPixels) {
    if (videoElement === null || videoElement.videoWidth === 0) {
      throw new Error("Camera is not available");
    }

    return capture(widthInPixels, {
      createBitmap: () => createImageBitmap(videoElement),
      createCanvas: () => document.createElement("canvas"),
    });
  };
}
