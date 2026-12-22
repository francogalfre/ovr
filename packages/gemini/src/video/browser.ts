import type { Logger } from "@ovr/observability/schema";

import { captureFrameWithinLimit } from "@ovr/gemini/video/capture";
import { createCameraFrames } from "@ovr/gemini/video/frames";
import { playFrameVideo } from "@ovr/gemini/video/playback";
import type {
  CameraFrames,
  CameraFramesCallbacks,
  FrameEnvironment,
  FrameSource,
} from "@ovr/gemini/video/schema";

export function createBrowserCameraFrames(
  callbacks: CameraFramesCallbacks,
  logger: Logger,
): CameraFrames {
  return createCameraFrames(createBrowserEnvironment(logger), callbacks);
}

function createBrowserEnvironment(logger: Logger): FrameEnvironment {
  return {
    createSource: (track) => createBrowserSource(track, logger),
    schedule: (callback, intervalInMilliseconds) =>
      window.setInterval(callback, intervalInMilliseconds),
    cancel: (handle) => window.clearInterval(handle),
  };
}

function createBrowserSource(track: MediaStreamTrack, logger: Logger): FrameSource {
  const video = createFrameVideo(track);

  playFrameVideo(video, logger);

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  return {
    captureJpegBase64: () =>
      context === null ? null : captureFrameWithinLimit({ video, canvas, context }),
    stop() {
      video.srcObject = null;
      video.pause();
    },
  };
}

function createFrameVideo(track: MediaStreamTrack): HTMLVideoElement {
  const video = document.createElement("video");

  video.muted = true;
  video.playsInline = true;
  video.srcObject = new MediaStream([track]);

  return video;
}
