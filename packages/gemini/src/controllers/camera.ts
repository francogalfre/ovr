import type { GeminiSessionRuntime } from "@ovr/gemini/controllers/schema";

export function changeCamera(runtime: GeminiSessionRuntime, track: MediaStreamTrack | null): void {
  if (runtime.isClosed || runtime.isClosing) {
    track?.stop();
    return;
  }

  runtime.camera = track;
  runtime.videoFrames?.setTrack(track);
}
