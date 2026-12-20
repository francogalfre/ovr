import { NOOP_LOGGER } from "@ovr/observability/logger";

import type { LiveSession, LiveSessionConnection } from "@ovr/contracts/live/contract";
import { createLiveEvents } from "@ovr/contracts/live/events";
import type { CameraFrames } from "@ovr/gemini/live/video/schema";
import { createBrowserCameraFrames } from "@ovr/gemini/live/video/browser";
import { createGeminiLiveEventHandler } from "@ovr/gemini/live/interactions/events";
import { createGeminiPeerConnector } from "@ovr/gemini/live/interactions/connection";
import { createGeminiEventQueue } from "@ovr/gemini/live/interactions/queue";
import { createGeminiSessionLifecycle } from "@ovr/gemini/live/interactions/lifecycle";
import { createGeminiConnectionSetup } from "@ovr/gemini/live/interactions/setup";
import { createGeminiCameraController } from "@ovr/gemini/live/interactions/camera";
import { createGeminiToolResults } from "@ovr/gemini/live/interactions/results";
import { GEMINI_LIVE_MODEL, GEMINI_LIVE_THINKING_LEVEL } from "@ovr/gemini/live/limits";
import type { GeminiInteractionsOptions } from "@ovr/gemini/live/interactions/protocol";
import { buildGeminiLiveInteractionRequest } from "@ovr/gemini/live/interactions/protocol";
import { waitForChannelClose } from "@ovr/gemini/live/interactions/transport";

export {
  buildGeminiLiveInteractionRequest,
  parseGeminiLiveServerEvent,
  summarizeGeminiLiveServerEvent,
} from "@ovr/gemini/live/interactions/protocol";
export type { GeminiInteractionsOptions } from "@ovr/gemini/live/interactions/protocol";

const GEMINI_CLOSE_ACK_TIMEOUT_IN_MILLISECONDS = 2_000;

const MALFORMED_TOOL_CALL_MESSAGE = "The tool call arguments do not match the tool schema";

export function createGeminiLiveSession(options: GeminiInteractionsOptions): LiveSession {
  const events = createLiveEvents();
  const logger = (options.logger ?? NOOP_LOGGER).withScope("gemini");
  const requestFetch = options.fetch ?? fetch;
  const createPeerConnection = options.createPeerConnection ?? (() => new RTCPeerConnection());
  const createVideoFrames = options.createVideoFrames ?? createBrowserCameraFrames;
  const interactionBody = buildGeminiLiveInteractionRequest(options);
  const pendingToolNames = new Map<string, string>();
  let connection: LiveSessionConnection | null = null;
  let currentCameraTrack: MediaStreamTrack | null = null;
  let interactionId: string | null = null;
  let peerConnection: RTCPeerConnection | null = null;
  let eventChannel: RTCDataChannel | null = null;
  let videoFrames: CameraFrames | null = null;
  let reconnecting: Promise<void> | null = null;
  let isClosed = false;
  let isClosing = false;
  let closingEvent: "interaction.complete" | "interaction.cancel" = "interaction.complete";
  let closingEventSent = false;
  let closeTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let setupAbortController: AbortController | null = null;
  let setupTimeoutId: ReturnType<typeof setTimeout> | null = null;

  logger.info("gemini.session.create", {
    model: options.model ?? GEMINI_LIVE_MODEL,
    language: options.language,
    toolCount: options.tools.length,
    toolNames: options.tools.map((tool) => tool.name),
    thinkingLevel: GEMINI_LIVE_THINKING_LEVEL,
    systemInstructionLength: options.systemInstruction.length,
  });

  const {
    sendEvent,
    flushQueuedEvents,
    clear: clearQueuedEvents,
  } = createGeminiEventQueue({
    getChannel: () => eventChannel,
    isClosed: () => isClosed,
    isClosing: () => isClosing,
  });

  const { sendToolResult, respondToTool, addContext } = createGeminiToolResults({
    sendEvent,
    pendingToolNames,
    getIsClosed: () => isClosed,
    getIsClosing: () => isClosing,
    logger,
  });

  const handleServerEvent = createGeminiLiveEventHandler({
    events,
    logger,
    pendingToolNames,
    isClosed: () => isClosed,
    isClosing: () => isClosing,
    reconnect: () => void reconnect(),
    rejectToolCall: (malformedCall) =>
      sendToolResult(malformedCall.callId, malformedCall.name, {
        error: MALFORMED_TOOL_CALL_MESSAGE,
      }),
    finishWithError: (message) => finishWithError(message),
    finishClosed: () => finishClosed(),
  });

  const peerConnector = createGeminiPeerConnector({
    apiKey: options.apiKey,
    logger,
    requestFetch,
    createPeerConnection,
    getInteractionId: () => interactionId,
    getConnection: () => connection,
    getPeerConnection: () => peerConnection,
    setPeerConnection: (value) => (peerConnection = value),
    getEventChannel: () => eventChannel,
    setEventChannel: (value) => (eventChannel = value),
    isClosed: () => isClosed,
    isClosing: () => isClosing,
    isReconnecting: () => reconnecting !== null,
    getVideoFrames: () => videoFrames,
    getCameraTrack: () => currentCameraTrack,
    handleServerEvent,
    sendClosingEvent: () => sendClosingEvent(),
    flushQueuedEvents,
    onConnectionFailure: () => finishWithError("Gemini Live WebRTC connection failed"),
    onEventChannelClose: () => finishWithError("Gemini Live event channel closed"),
  });

  function clearSetupTimeout(): void {
    if (setupTimeoutId === null) {
      return;
    }

    globalThis.clearTimeout(setupTimeoutId);
    setupTimeoutId = null;
  }

  function closePeerConnection(): void {
    eventChannel = null;
    peerConnection?.close();
    peerConnection = null;
    if (connection?.audioElement !== undefined && connection.audioElement !== null) {
      connection.audioElement.srcObject = null;
    }
  }

  function stopConnectionTracks(): void {
    connection?.microphone.stop();
    currentCameraTrack?.stop();
    currentCameraTrack = null;
  }

  const lifecycle = createGeminiSessionLifecycle({
    events,
    logger,
    getIsClosed: () => isClosed,
    setIsClosed: (closed) => (isClosed = closed),
    getIsClosing: () => isClosing,
    setIsClosing: (closing) => (isClosing = closing),
    getCloseTimeoutId: () => closeTimeoutId,
    setCloseTimeoutId: (timeoutId) => (closeTimeoutId = timeoutId),
    abortSetup: () => {
      setupAbortController?.abort();
      setupAbortController = null;
      clearSetupTimeout();
    },
    cleanupResources: () => {
      videoFrames?.close();
      videoFrames = null;
      closePeerConnection();
      stopConnectionTracks();
    },
    stopTracks: stopConnectionTracks,
    clearQueuedEvents,
    clearPendingToolNames: () => pendingToolNames.clear(),
    getInteractionId: () => interactionId,
    hasPeerConnection: () => peerConnection !== null,
    getClosingEvent: () => closingEvent,
    setClosingEvent: (event) => (closingEvent = event),
    isClosingEventSent: () => closingEventSent,
    setClosingEventSent: (sent) => (closingEventSent = sent),
    sendEvent,
    closeAckTimeout: GEMINI_CLOSE_ACK_TIMEOUT_IN_MILLISECONDS,
  });
  const { finishClosed, scheduleCloseFallback, sendClosingEvent, finishWithError } = lifecycle;
  const connect = createGeminiConnectionSetup({
    apiKey: options.apiKey,
    logger,
    interactionBody,
    requestFetch,
    createVideoFrames,
    setConnection: (value) => (connection = value),
    getConnection: () => connection,
    setCameraTrack: (value) => (currentCameraTrack = value),
    setInteractionId: (value) => (interactionId = value),
    getInteractionId: () => interactionId,
    getIsClosed: () => isClosed,
    getIsClosing: () => isClosing,
    getPeerConnection: () => peerConnection,
    setSetupAbortController: (value) => (setupAbortController = value),
    setSetupTimeoutId: (value) => (setupTimeoutId = value),
    clearSetupTimeout,
    setVideoFrames: (value) => (videoFrames = value),
    sendVideoFrame: (jpegBase64) => {
      sendEvent(
        {
          event_type: "input.video.append",
          mime_type: "image/jpeg",
          data: jpegBase64,
        },
        false,
      );
    },
    connectPeer: (signal) => peerConnector.connectPeer(signal),
    finishClosed,
    sendClosingEvent,
    scheduleCloseFallback,
    finishWithError,
  });
  const setCamera = createGeminiCameraController({
    isClosed: () => isClosed,
    isClosing: () => isClosing,
    getVideoFrames: () => videoFrames,
    setCameraTrack: (track) => (currentCameraTrack = track),
  });

  async function reconnect(): Promise<void> {
    if (reconnecting !== null || isClosed || isClosing || interactionId === null) {
      return;
    }

    logger.info("gemini.reconnect.start", { interactionId });
    videoFrames?.setTrack(null);
    reconnecting = Promise.resolve()
      .then(async () => {
        const previousChannel = eventChannel;
        if (previousChannel?.readyState === "open") {
          logger.info("gemini.reconnect.detach", { interactionId });
          sendEvent({ event_type: "interaction.disconnect" }, false);
          previousChannel.close();
          const detached = await waitForChannelClose(previousChannel);
          if (!detached) {
            throw new Error("Gemini Live did not detach before reconnecting");
          }
        }

        closePeerConnection();
        await peerConnector.connectPeer();
        logger.info("gemini.reconnect.connected", { interactionId });
      })
      .catch(() => {
        logger.warn("gemini.reconnect.failed", { interactionId });
        finishWithError("Gemini Live could not reconnect");
      })
      .finally(() => {
        reconnecting = null;
      });

    await reconnecting;
  }

  function close(): void {
    if (isClosed || isClosing) {
      return;
    }

    if (connection === null && interactionId === null) {
      logger.info("gemini.close.requested", { closingEvent, hasInteraction: false });
      finishClosed();
      return;
    }

    isClosing = true;
    closingEvent = setupAbortController === null ? "interaction.complete" : "interaction.cancel";
    logger.info("gemini.close.requested", { closingEvent, hasInteraction: true });
    stopConnectionTracks();
    setupAbortController?.abort();
    sendClosingEvent();
    if (setupAbortController !== null) {
      scheduleCloseFallback();
    } else if (!closingEventSent && interactionId !== null && peerConnection !== null) {
      scheduleCloseFallback();
    }
  }

  return {
    connect,
    setCamera,
    respondToTool,
    addContext,
    close,
    subscribe: events.subscribe,
  };
}
