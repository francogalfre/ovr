import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger } from "@ovr/observability/schema";

import type { JsonObject, LiveSessionConnection } from "@ovr/contracts/live/contract";
import { createInteraction } from "@ovr/gemini/live/interactions/transport";
import { GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS } from "@ovr/gemini/live/interactions/transport";
import type { CameraFrames } from "@ovr/gemini/live/video/schema";
import type { GeminiInteractionsOptions } from "@ovr/gemini/live/interactions/protocol";

type GeminiConnectionSetupOptions = {
  apiKey: string;
  logger?: Logger;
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
  const logger = (options.logger ?? NOOP_LOGGER).withScope("gemini");

  return async function connect(connection: LiveSessionConnection): Promise<void> {
    if (options.getConnection() !== null || options.getIsClosed()) {
      throw new Error("Gemini Live session cannot connect in its current state");
    }

    options.setConnection(connection);
    options.setCameraTrack(connection.camera);
    const setupController = new AbortController();
    const connectSpan = logger.span("gemini.connect");

    logger.info("gemini.connect.start", { hasCamera: connection.camera !== null });
    options.setSetupAbortController(setupController);
    options.setSetupTimeoutId(
      globalThis.setTimeout(() => {
        logger.warn("gemini.connect.timeout", {
          timeoutInMilliseconds: GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS,
        });
        setupController.abort();
      }, GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS),
    );
    try {
      const interactionId = await createInteraction(
        options.apiKey,
        options.interactionBody,
        options.requestFetch,
        setupController.signal,
        logger,
      );
      options.setInteractionId(interactionId);
      if (options.getIsClosed() || options.getIsClosing() || setupController.signal.aborted) {
        options.clearSetupTimeout();
        options.setSetupAbortController(null);
        connectSpan.cancel({ reason: "closed" });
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
      logger.info("gemini.connected", { interactionId });
      connectSpan.end({ interactionId });
    } catch (error) {
      options.clearSetupTimeout();
      options.setSetupAbortController(null);
      if (options.getIsClosing()) {
        connectSpan.cancel({ reason: "closing" });
        if (options.getInteractionId() !== null && options.getPeerConnection() !== null) {
          options.sendClosingEvent();
          options.scheduleCloseFallback();
        } else {
          options.finishClosed();
        }
      } else {
        const message = error instanceof Error ? error.message : "Gemini Live connection error";
        connectSpan.fail(error instanceof Error ? error : new Error(message));
        options.finishWithError(message);
      }
      throw error;
    }
  };
}
