import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import { CORRECTION_VIEW_WIDTH_IN_PIXELS } from "@ovr/vision/contour/limits";
import type { CorrectionCapture, CorrectionFrame } from "@ovr/vision/contour/schema";
import { encodeImage } from "@ovr/drawing/overlay/encode";
import { grayFrameFromImageData } from "@ovr/vision/tracking/gray";
import { TRACKING_FRAME_WIDTH_IN_PIXELS } from "@ovr/vision/tracking/limits";

import { createBrowserCameraCapture } from "@/camera/browser-capture";

function readCanvas(
  canvas: HTMLCanvasElement,
  source: ImageBitmap | HTMLVideoElement,
  width: number,
  height: number,
): ReferenceFrame | null {
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (context === null) {
    return null;
  }

  context.drawImage(source, 0, 0, width, height);

  return grayFrameFromImageData(context.getImageData(0, 0, width, height));
}

function readReference(bitmap: ImageBitmap, canvas: HTMLCanvasElement): ReferenceFrame | null {
  const scale = Math.min(1, TRACKING_FRAME_WIDTH_IN_PIXELS / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  return readCanvas(canvas, bitmap, width, height);
}

function readView(
  videoElement: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): ReferenceFrame | null {
  if (videoElement.videoWidth === 0 || videoElement.videoHeight === 0) {
    return null;
  }

  const width = Math.min(CORRECTION_VIEW_WIDTH_IN_PIXELS, videoElement.videoWidth);
  const height = Math.max(
    1,
    Math.round((videoElement.videoHeight * width) / videoElement.videoWidth),
  );

  return readCanvas(canvas, videoElement, width, height);
}

export function createCorrectionCapture(videoElement: HTMLVideoElement | null): CorrectionCapture {
  const trimCanvas = document.createElement("canvas");
  const viewCanvas = document.createElement("canvas");
  const captureCameraFrame = createBrowserCameraCapture(videoElement);

  async function captureFrame(): Promise<CorrectionFrame | null> {
    try {
      const blob = await captureCameraFrame(OVERLAY_CAPTURE_WIDTH_IN_PIXELS);
      const { base64 } = await encodeImage(blob);
      const bitmap = await createImageBitmap(blob);

      try {
        const reference = readReference(bitmap, trimCanvas);

        return reference === null ? null : { image: base64, reference };
      } finally {
        bitmap.close();
      }
    } catch {
      return null;
    }
  }

  function captureView(): ReferenceFrame | null {
    return videoElement === null ? null : readView(videoElement, viewCanvas);
  }

  return { captureView, captureFrame };
}
