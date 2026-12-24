import { grayFrameFromImageData } from "@ovr/vision/tracking/gray";
import { TRACKING_FRAME_WIDTH_IN_PIXELS } from "@ovr/vision/tracking/limits";
import type { GrayFrame } from "@ovr/vision/tracking/schema";

export function createReferenceCapture(
  videoElement: HTMLVideoElement | null,
): () => GrayFrame | null {
  if (videoElement === null) {
    return () => null;
  }

  return () => createVideoFrameCapture(videoElement, document.createElement("canvas"))();
}

export function createVideoFrameCapture(
  videoElement: HTMLVideoElement,
  canvasElement: HTMLCanvasElement,
): () => GrayFrame | null {
  const context = canvasElement.getContext("2d", { willReadFrequently: true });

  if (context === null) {
    throw new Error("Canvas 2D context unavailable");
  }

  return function captureVideoFrame(): GrayFrame | null {
    if (videoElement.videoWidth === 0 || videoElement.videoHeight === 0) {
      return null;
    }

    const scale = Math.min(1, TRACKING_FRAME_WIDTH_IN_PIXELS / videoElement.videoWidth);
    const width = Math.max(1, Math.round(videoElement.videoWidth * scale));
    const height = Math.max(1, Math.round(videoElement.videoHeight * scale));

    if (canvasElement.width !== width) {
      canvasElement.width = width;
    }

    if (canvasElement.height !== height) {
      canvasElement.height = height;
    }

    context.drawImage(videoElement, 0, 0, width, height);

    const imageData = context.getImageData(0, 0, width, height);

    return grayFrameFromImageData(imageData);
  };
}
