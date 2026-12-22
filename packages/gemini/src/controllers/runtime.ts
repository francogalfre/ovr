import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger } from "@ovr/observability/schema";

import { createLiveEvents } from "@ovr/contracts/live/events";
import type { GeminiSessionRuntime } from "@ovr/gemini/controllers/schema";
import { GEMINI_LIVE_MODEL, GEMINI_LIVE_THINKING_LEVEL } from "@ovr/gemini/limits";
import type { GeminiInteractionsOptions } from "@ovr/gemini/options";
import { buildGeminiLiveInteractionRequest } from "@ovr/gemini/services/interaction";
import { createBrowserCameraFrames } from "@ovr/gemini/video/browser";
import type { CameraFramesFactory } from "@ovr/gemini/video/schema";

export function createSessionRuntime(options: GeminiInteractionsOptions): GeminiSessionRuntime {
  const logger = (options.logger ?? NOOP_LOGGER).withScope("gemini");
  const interactionBody = buildGeminiLiveInteractionRequest(options);

  logSessionCreation(options, logger);

  return {
    options,
    events: createLiveEvents(),
    logger,
    interactionBody,
    requestFetch: options.fetch ?? fetch,
    createPeerConnection: options.createPeerConnection ?? (() => new RTCPeerConnection()),
    createVideoFrames: options.createVideoFrames ?? createDefaultVideoFrames(logger),
    pendingToolNames: new Map(),
    queuedEvents: [],
    connection: null,
    camera: null,
    interactionId: null,
    peerConnection: null,
    eventChannel: null,
    videoFrames: null,
    reconnecting: null,
    setupAbortController: null,
    setupTimeoutId: null,
    closeTimeoutId: null,
    closingEvent: "interaction.complete",
    isClosingEventSent: false,
    isClosing: false,
    isClosed: false,
  };
}

function createDefaultVideoFrames(logger: Logger): CameraFramesFactory {
  return (callbacks) => createBrowserCameraFrames(callbacks, logger);
}

function logSessionCreation(options: GeminiInteractionsOptions, logger: Logger): void {
  logger.info("gemini.session.create", {
    model: options.model ?? GEMINI_LIVE_MODEL,
    language: options.language,
    toolCount: options.tools.length,
    toolNames: options.tools.map((tool) => tool.name),
    thinkingLevel: GEMINI_LIVE_THINKING_LEVEL,
    systemInstructionLength: options.systemInstruction.length,
  });
}
