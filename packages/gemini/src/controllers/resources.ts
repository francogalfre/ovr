import type { GeminiSessionRuntime } from "@ovr/gemini/controllers/schema";

export function clearSetupTimeout(runtime: GeminiSessionRuntime): void {
  if (runtime.setupTimeoutId === null) {
    return;
  }

  globalThis.clearTimeout(runtime.setupTimeoutId);
  runtime.setupTimeoutId = null;
}

export function finishSetup(runtime: GeminiSessionRuntime): void {
  clearSetupTimeout(runtime);
  runtime.setupAbortController = null;
}

export function closePeerConnection(runtime: GeminiSessionRuntime): void {
  runtime.eventChannel = null;
  runtime.peerConnection?.close();
  runtime.peerConnection = null;

  const audioElement = runtime.connection?.audioElement;

  if (audioElement !== undefined && audioElement !== null) {
    audioElement.srcObject = null;
  }
}

export function stopConnectionTracks(runtime: GeminiSessionRuntime): void {
  runtime.connection?.microphone.stop();
  runtime.camera?.stop();
  runtime.camera = null;
}

export function releaseResources(runtime: GeminiSessionRuntime): void {
  runtime.videoFrames?.close();
  runtime.videoFrames = null;
  closePeerConnection(runtime);
  stopConnectionTracks(runtime);
}
