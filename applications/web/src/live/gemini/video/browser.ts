import { GEMINI_VIDEO_MIME_TYPE } from "@/live/gemini/limits";
import {
  FRAME_MAX_WIDTH_IN_PIXELS,
  JPEG_DATA_URL_PREFIX_SEPARATOR,
  JPEG_QUALITY,
} from "@/live/gemini/video/limits";
import { createCameraFrames } from "@/live/gemini/video/frames";
import type {
  CameraFrames,
  CameraFramesCallbacks,
  FrameEnvironment,
  FrameSource,
} from "@/live/gemini/video/schema";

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

      const width = Math.min(FRAME_MAX_WIDTH_IN_PIXELS, video.videoWidth);
      const height = Math.round((width * video.videoHeight) / video.videoWidth);
      canvas.width = width;
      canvas.height = height;
      context.drawImage(video, 0, 0, width, height);

      const dataUrl = canvas.toDataURL(GEMINI_VIDEO_MIME_TYPE, JPEG_QUALITY);
      const separatorIndex = dataUrl.indexOf(JPEG_DATA_URL_PREFIX_SEPARATOR);
      if (separatorIndex === -1) {
        return null;
      }

      return dataUrl.slice(separatorIndex + 1);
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
