import type { JsonObject, LiveSessionConnection } from "@/live/contract";
import { createInteraction } from "@/live/gemini/interactions/transport";
import { GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS } from "@/live/gemini/interactions/transport";
import type { CameraFrames } from "@/live/gemini/video/schema";
import type { GeminiInteractionsOptions } from "@/live/gemini/interactions/protocol";

type GeminiConnectionSetupOptions = {
  apiKey: string;
  interactionBody: JsonObject;
  requestFetch: typeof fetch;
  createVideoFrames: NonNullable<GeminiInteractionsOptions["createVideoFrames"]>;
  setConnection: (connection: LiveSessionConnection) => void;
  getConnection: () => LiveSessionConnection | null;
  setCameraTrack: (track: MediaStreamTrack | null) => void;
  setInteractionId: (id: string) => void;
  getInteractionId: () => string | null;
  getIsClosed: () => boolean;
  getIsClosing: () => boolean;
  getPeerConnection: () => RTCPeerConnection | null;
  setSetupAbortController: (controller: AbortController | null) => void;
  setSetupTimeoutId: (timeoutId: ReturnType<typeof setTimeout> | null) => void;
  clearSetupTimeout: () => void;
  setVideoFrames: (frames: CameraFrames) => void;
  sendVideoFrame: (jpegBase64: string) => void;
  connectPeer: (signal: AbortSignal) => Promise<void>;
  finishClosed: () => void;
  sendClosingEvent: () => void;
  scheduleCloseFallback: () => void;
  finishWithError: (message: string) => void;
};

export function createGeminiConnectionSetup(options: GeminiConnectionSetupOptions) {
  return async function connect(connection: LiveSessionConnection): Promise<void> {
    if (options.getConnection() !== null || options.getIsClosed()) {
      throw new Error("Gemini Live session cannot connect in its current state");
    }

    options.setConnection(connection);
    options.setCameraTrack(connection.camera);
    const setupController = new AbortController();
    options.setSetupAbortController(setupController);
    options.setSetupTimeoutId(
      globalThis.setTimeout(() => setupController.abort(), GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS),
    );
    try {
      const interactionId = await createInteraction(
        options.apiKey,
        options.interactionBody,
        options.requestFetch,
        setupController.signal,
      );
      options.setInteractionId(interactionId);
      if (options.getIsClosed() || options.getIsClosing() || setupController.signal.aborted) {
        options.clearSetupTimeout();
        options.setSetupAbortController(null);
        if (!options.getIsClosed()) {
          options.finishClosed();
        }
        return;
      }

      options.setVideoFrames(
        options.createVideoFrames({
          onFrame: options.sendVideoFrame,
        }),
      );
      await options.connectPeer(setupController.signal);
      options.clearSetupTimeout();
      options.setSetupAbortController(null);
    } catch (error) {
      options.clearSetupTimeout();
      options.setSetupAbortController(null);
      if (options.getIsClosing()) {
        if (options.getInteractionId() !== null && options.getPeerConnection() !== null) {
          options.sendClosingEvent();
          options.scheduleCloseFallback();
        } else {
          options.finishClosed();
        }
      } else {
        const message = error instanceof Error ? error.message : "Gemini Live connection error";
        options.finishWithError(message);
      }
      throw error;
    }
  };
}
