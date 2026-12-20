import { GEMINI_VIDEO_FRAME_INTERVAL_IN_MILLISECONDS } from "@ovr/gemini/live/limits";
import type {
  CameraFrames,
  CameraFramesCallbacks,
  FrameEnvironment,
  FrameSource,
} from "@ovr/gemini/live/video/schema";

export function createCameraFrames(
  environment: FrameEnvironment,
  callbacks: CameraFramesCallbacks,
): CameraFrames {
  let source: FrameSource | null = null;
  let timerHandle: number | null = null;

  function capture(): void {
    if (source === null) {
      return;
    }

    const frame = source.captureJpegBase64();
    if (frame !== null) {
      callbacks.onFrame(frame);
    }
  }

  function stop(): void {
    if (timerHandle !== null) {
      environment.cancel(timerHandle);
      timerHandle = null;
    }

    if (source !== null) {
      source.stop();
      source = null;
    }
  }

  function setTrack(track: MediaStreamTrack | null): void {
    stop();

    if (track === null) {
      return;
    }

    source = environment.createSource(track);
    capture();
    timerHandle = environment.schedule(capture, GEMINI_VIDEO_FRAME_INTERVAL_IN_MILLISECONDS);
  }

  return { setTrack, close: stop };
}
