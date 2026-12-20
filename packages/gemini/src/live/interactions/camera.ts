import type { CameraFrames } from "@ovr/gemini/live/video/schema";

export function createGeminiCameraController(options: {
  isClosed: () => boolean;
  isClosing: () => boolean;
  getVideoFrames: () => CameraFrames | null;
  setCameraTrack: (track: MediaStreamTrack | null) => void;
}) {
  return function setCamera(track: MediaStreamTrack | null): void {
    if (options.isClosed() || options.isClosing()) {
      track?.stop();
      return;
    }

    options.setCameraTrack(track);
    options.getVideoFrames()?.setTrack(track);
  };
}
