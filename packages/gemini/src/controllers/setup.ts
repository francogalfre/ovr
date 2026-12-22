import type { LiveSessionConnection } from "@ovr/contracts/live/contract";
import type { Span } from "@ovr/observability/schema";

import {
  finishClosed,
  finishWithError,
  scheduleCloseFallback,
  sendClosingEvent,
} from "@ovr/gemini/controllers/lifecycle";
import { connectPeer } from "@ovr/gemini/controllers/peer";
import { finishSetup } from "@ovr/gemini/controllers/resources";
import type {
  GeminiSessionRuntime,
  PeerRequest,
  SessionConnectRequest,
} from "@ovr/gemini/controllers/schema";
import { sendEvent } from "@ovr/gemini/events/queue";
import { GEMINI_VIDEO_MIME_TYPE, GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS } from "@ovr/gemini/limits";
import { createInteraction } from "@ovr/gemini/services/interaction";

export async function connectSession(
  runtime: GeminiSessionRuntime,
  request: SessionConnectRequest,
): Promise<void> {
  claimConnection(runtime, request.connection);

  const controller = new AbortController();
  const span = runtime.logger.span("gemini.connect");

  runtime.logger.info("gemini.connect.start", { hasCamera: request.connection.camera !== null });
  startSetupTimeout(runtime, controller);

  try {
    await establishSession(
      runtime,
      { handleServerEvent: request.handleServerEvent, signal: controller.signal },
      span,
    );
  } catch (error) {
    recoverSetup(runtime, span, error instanceof Error ? error : null);
    throw error;
  }
}

function claimConnection(runtime: GeminiSessionRuntime, connection: LiveSessionConnection): void {
  if (runtime.connection !== null || runtime.isClosed) {
    throw new Error("Gemini Live session cannot connect in its current state");
  }

  runtime.connection = connection;
  runtime.camera = connection.camera;
}

function startSetupTimeout(runtime: GeminiSessionRuntime, controller: AbortController): void {
  runtime.setupAbortController = controller;
  runtime.setupTimeoutId = globalThis.setTimeout(() => {
    runtime.logger.warn("gemini.connect.timeout", {
      timeoutInMilliseconds: GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS,
    });
    controller.abort();
  }, GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS);
}

async function establishSession(
  runtime: GeminiSessionRuntime,
  request: PeerRequest,
  span: Span,
): Promise<void> {
  const interactionId = await createInteraction(
    runtime.options.apiKey,
    runtime.interactionBody,
    runtime.requestFetch,
    request.signal,
    runtime.logger,
  );
  runtime.interactionId = interactionId;

  if (runtime.isClosed || runtime.isClosing || request.signal.aborted) {
    abandonSetup(runtime, span);
    return;
  }

  runtime.videoFrames = runtime.createVideoFrames({
    onFrame: (jpegBase64) => sendVideoFrame(runtime, jpegBase64),
  });
  await connectPeer(runtime, request);
  finishSetup(runtime);
  runtime.logger.info("gemini.connected", { interactionId });
  span.end({ interactionId });
}

function abandonSetup(runtime: GeminiSessionRuntime, span: Span): void {
  finishSetup(runtime);
  span.cancel({ reason: "closed" });

  if (!runtime.isClosed) {
    finishClosed(runtime);
  }
}

function sendVideoFrame(runtime: GeminiSessionRuntime, jpegBase64: string): void {
  sendEvent(
    runtime,
    { event_type: "input.video.append", mime_type: GEMINI_VIDEO_MIME_TYPE, data: jpegBase64 },
    false,
  );
}

function recoverSetup(runtime: GeminiSessionRuntime, span: Span, error: Error | null): void {
  finishSetup(runtime);

  if (runtime.isClosing) {
    span.cancel({ reason: "closing" });
    closeAbortedSetup(runtime);
    return;
  }

  const failure = error ?? new Error("Gemini Live connection error");

  span.fail(failure);
  finishWithError(runtime, failure.message);
}

function closeAbortedSetup(runtime: GeminiSessionRuntime): void {
  if (runtime.interactionId === null || runtime.peerConnection === null) {
    finishClosed(runtime);
    return;
  }

  sendClosingEvent(runtime);
  scheduleCloseFallback(runtime);
}
