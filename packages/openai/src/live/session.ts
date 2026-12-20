import { NOOP_LOGGER } from "@ovr/observability/logger";

import { createLiveEvents } from "@ovr/contracts/live/events";
import type { JsonObject, LiveSession, LiveSessionConnection } from "@ovr/contracts/live/contract";
import { createOpenAIEventHandler } from "@ovr/openai/live/events";
import { createOpenAISession } from "@ovr/openai/live/connection";
import {
  OPENAI_CLOSE_ACK_TIMEOUT_IN_MILLISECONDS,
  OPENAI_LIVE_EVENT_CHANNEL_LABEL,
} from "@ovr/openai/live/limits";
import type { OpenAIInteractionsOptions } from "@ovr/openai/live/options";
import { readMessageText } from "@ovr/openai/live/protocol";
import {
  bindAudioTrack,
  closePeerResources,
  sendChannelEvent,
  waitForChannelOpen,
  waitForIceGathering,
} from "@ovr/openai/live/transport";

export function createOpenAILiveSession(options: OpenAIInteractionsOptions): LiveSession {
  const events = createLiveEvents();
  const logger = (options.logger ?? NOOP_LOGGER).withScope("openai");
  const requestFetch = options.fetch ?? fetch;
  const createPeerConnection = options.createPeerConnection ?? (() => new RTCPeerConnection());
  const contexts: string[] = [];
  let connection: LiveSessionConnection | null = null;
  let currentCameraTrack: MediaStreamTrack | null = null;
  let peerConnection: RTCPeerConnection | null = null;
  let eventChannel: RTCDataChannel | null = null;
  let isClosed = false;
  let isClosing = false;
  let hasEmittedClosed = false;
  let hasReconnected = false;
  let isReconnecting = false;
  let closeTimeoutId: ReturnType<typeof setTimeout> | null = null;

  logger.info("openai.session.create", {
    model: options.model ?? "gpt-live-1.2",
    language: options.language,
    toolNames: options.tools.map((tool) => tool.name),
    systemInstructionLength: options.systemInstruction.length,
  });

  const handleEvent = createOpenAIEventHandler({
    events,
    logger,
    finishClosed,
    finishWithError,
  });

  function clearCloseTimeout(): void {
    if (closeTimeoutId === null) {
      return;
    }

    globalThis.clearTimeout(closeTimeoutId);
    closeTimeoutId = null;
  }

  function cleanupPeer(): void {
    closePeerResources(peerConnection, eventChannel, connection);
    eventChannel = null;
    peerConnection = null;
  }
  function stopTracks(): void {
    connection?.microphone.stop();
    currentCameraTrack?.stop();
    currentCameraTrack = null;
  }

  function finishClosed(): void {
    if (hasEmittedClosed) {
      return;
    }

    hasEmittedClosed = true;
    isClosed = true;
    isClosing = false;
    clearCloseTimeout();
    logger.info("openai.closed", { hasPeerConnection: peerConnection !== null });
    cleanupPeer();
    stopTracks();
    events.closed();
  }

  function scheduleCloseFallback(): void {
    clearCloseTimeout();
    closeTimeoutId = globalThis.setTimeout(() => {
      logger.warn("openai.close.timeout", {
        timeoutInMilliseconds: OPENAI_CLOSE_ACK_TIMEOUT_IN_MILLISECONDS,
      });
      finishClosed();
    }, OPENAI_CLOSE_ACK_TIMEOUT_IN_MILLISECONDS);
  }

  function finishWithError(message: string): void {
    if (isClosed || hasEmittedClosed) {
      return;
    }

    logger.error("openai.failed", { message });
    events.error({ message });
    finishClosed();
  }

  function sendEvent(event: JsonObject): void {
    sendChannelEvent(eventChannel, event, logger);
  }
  function sendContexts(): void {
    for (const text of contexts) {
      sendEvent({ type: "session.thinking.append", event_id: crypto.randomUUID(), content: text });
    }
  }

  function reconnect(): void {
    if (isClosed || isClosing || isReconnecting) {
      return;
    }
    if (hasReconnected) {
      finishWithError("OpenAI Live connection lost");
      return;
    }

    hasReconnected = true;
    isReconnecting = true;
    logger.info("openai.reconnect.start");
    events.speakingStopped();
    cleanupPeer();
    void connectPeer(true)
      .then(() => {
        isReconnecting = false;
        logger.info("openai.reconnect.connected");
      })
      .catch((error: Error) => {
        isReconnecting = false;
        if (!isClosed && !isClosing) {
          finishWithError(
            error.message.length > 0 ? error.message : "OpenAI Live could not reconnect",
          );
        }
      });
  }

  async function connectPeer(isReconnect: boolean): Promise<void> {
    const currentConnection = connection;
    if (currentConnection === null || isClosed) {
      return;
    }

    const peer = createPeerConnection();
    peerConnection = peer;
    peer.addTrack(currentConnection.microphone, new MediaStream([currentConnection.microphone]));
    if (currentConnection.camera !== null) {
      peer.addTrack(currentConnection.camera, new MediaStream([currentConnection.camera]));
    }
    bindAudioTrack(peer, () => connection, events);
    peer.addEventListener("connectionstatechange", () => {
      if (peerConnection !== peer || isClosed || isClosing) {
        return;
      }
      if (peer.connectionState === "failed") {
        logger.warn("openai.peer.failed");
        reconnect();
      }
    });

    const channel = peer.createDataChannel(OPENAI_LIVE_EVENT_CHANNEL_LABEL);
    eventChannel = channel;
    channel.addEventListener("message", (event) => {
      if (peerConnection !== peer) {
        return;
      }
      const text = readMessageText(event);
      if (text !== null && text.length > 0) {
        handleEvent(text);
      }
    });
    channel.addEventListener("close", () => {
      if (peerConnection === peer && !isClosed && !isClosing) {
        logger.warn("openai.channel.closed");
        reconnect();
      }
    });
    channel.addEventListener("error", () => {
      if (peerConnection === peer && !isClosed && !isClosing) {
        logger.warn("openai.channel.error");
        reconnect();
      }
    });

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await waitForIceGathering(peer);
    const offerSdp = peer.localDescription?.sdp;
    if (offerSdp === undefined) {
      throw new Error("OpenAI Live could not create a WebRTC offer");
    }

    const response = await createOpenAISession(
      options.apiKey,
      offerSdp,
      requestFetch,
      options,
      logger,
    );
    if (peerConnection !== peer || isClosed) {
      return;
    }
    await peer.setRemoteDescription({ type: "answer", sdp: response.transport.sdp });
    await waitForChannelOpen(channel);
    if (isReconnect) {
      sendContexts();
    }
  }

  async function connect(nextConnection: LiveSessionConnection): Promise<void> {
    if (connection !== null || isClosed) {
      throw new Error("OpenAI Live session cannot connect in its current state");
    }

    connection = nextConnection;
    currentCameraTrack = nextConnection.camera;
    logger.info("openai.connect.start", { hasCamera: nextConnection.camera !== null });
    try {
      await connectPeer(false);
      if (!isClosed && !isClosing) {
        logger.info("openai.connected");
      }
    } catch (error) {
      if (isClosed) {
        return;
      }
      const message = error instanceof Error ? error.message : "OpenAI Live connection error";
      finishWithError(message);
      throw error;
    }
  }

  function setCamera(track: MediaStreamTrack | null): void {
    if (currentCameraTrack === track) {
      return;
    }
    currentCameraTrack?.stop();
    currentCameraTrack = track;
  }

  function respondToTool(callId: string, output: JsonObject): void {
    if (isClosed || isClosing) {
      return;
    }
    sendEvent({
      type: "response.item.create",
      item: {
        type: "function_call_output",
        call_id: callId,
        output: JSON.stringify(output),
      },
    });
    sendEvent({ type: "response.create" });
  }

  function addContext(text: string): void {
    if (isClosed || isClosing) {
      return;
    }
    contexts.push(text);
    sendEvent({ type: "session.thinking.append", event_id: crypto.randomUUID(), content: text });
  }

  function close(): void {
    if (isClosed || isClosing) {
      return;
    }
    logger.info("openai.close.requested");
    isClosing = true;
    stopTracks();
    const channel = eventChannel;
    if (channel !== null && channel.readyState === "open") {
      sendEvent({ type: "session.close" });
      scheduleCloseFallback();
      return;
    }
    finishClosed();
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
