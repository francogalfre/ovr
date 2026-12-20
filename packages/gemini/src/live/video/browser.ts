import { GEMINI_VIDEO_MIME_TYPE } from "@ovr/gemini/live/limits";
import {
  FRAME_MAX_WIDTH_IN_PIXELS,
  JPEG_DATA_URL_PREFIX_SEPARATOR,
  JPEG_QUALITY,
} from "@ovr/gemini/live/video/limits";
import { createCameraFrames } from "@ovr/gemini/live/video/frames";
import type {
  CameraFrames,
  CameraFramesCallbacks,
  FrameEnvironment,
  FrameSource,
} from "@ovr/gemini/live/video/schema";

const MAXIMUM_FRAME_BASE64_LENGTH = 60_000;
const MINIMUM_FRAME_WIDTH_IN_PIXELS = 160;
const FRAME_DOWNSCALE_FACTOR = 0.8;

function createBrowserSource(track: MediaStreamTrack): FrameSource {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.srcObject = new MediaStream([track]);
  void video.play();

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  return {
    captureJpegBase64() {
      if (context === null || video.videoWidth === 0 || video.videoHeight === 0) {
        return null;
      }

      let width = Math.min(FRAME_MAX_WIDTH_IN_PIXELS, video.videoWidth);

      while (width >= MINIMUM_FRAME_WIDTH_IN_PIXELS) {
        const height = Math.round((width * video.videoHeight) / video.videoWidth);
        canvas.width = width;
        canvas.height = height;
        context.drawImage(video, 0, 0, width, height);

        const dataUrl = canvas.toDataURL(GEMINI_VIDEO_MIME_TYPE, JPEG_QUALITY);
        const separatorIndex = dataUrl.indexOf(JPEG_DATA_URL_PREFIX_SEPARATOR);
        if (separatorIndex === -1) {
          return null;
        }

        const jpegBase64 = dataUrl.slice(separatorIndex + 1);
        if (jpegBase64.length <= MAXIMUM_FRAME_BASE64_LENGTH) {
          return jpegBase64;
        }

        width = Math.floor(width * FRAME_DOWNSCALE_FACTOR);
      }

      return null;
    },
    stop() {
      video.srcObject = null;
      video.pause();
    },
  };
}

const environment: FrameEnvironment = {
  createSource: createBrowserSource,
  schedule: (callback, intervalInMilliseconds) =>
    window.setInterval(callback, intervalInMilliseconds),
  cancel: (handle) => window.clearInterval(handle),
};

export function createBrowserCameraFrames(callbacks: CameraFramesCallbacks): CameraFrames {
  return createCameraFrames(environment, callbacks);
}
