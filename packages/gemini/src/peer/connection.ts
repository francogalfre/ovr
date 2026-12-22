import { z } from "zod";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger } from "@ovr/observability/schema";

import type { LiveSessionConnection } from "@ovr/contracts/live/contract";
import { waitForChannelOpen } from "@ovr/gemini/peer/channel";
import { negotiatePeerConnection } from "@ovr/gemini/peer/negotiate";
import type { CameraFrames } from "@ovr/gemini/video/schema";

export type GeminiPeerConnectorOptions = {
  apiKey: string;
  logger?: Logger;
  requestFetch: typeof fetch;
  createPeerConnection: () => RTCPeerConnection;
  getInteractionId: () => string | null;
  getConnection: () => LiveSessionConnection | null;
  getPeerConnection: () => RTCPeerConnection | null;
  setPeerConnection: (peerConnection: RTCPeerConnection) => void;
  getEventChannel: () => RTCDataChannel | null;
  setEventChannel: (eventChannel: RTCDataChannel) => void;
  isClosed: () => boolean;
  isClosing: () => boolean;
  isReconnecting: () => boolean;
  getVideoFrames: () => CameraFrames | null;
  getCameraTrack: () => MediaStreamTrack | null;
  handleServerEvent: (data: string) => void;
  sendClosingEvent: () => void;
  flushQueuedEvents: (channel: RTCDataChannel) => void;
  onConnectionFailure: () => void;
  onEventChannelClose: () => void;
};

type DecodedDataChannelMessage = {
  text: string;
  encoding: "text" | "array_buffer" | "array_buffer_view";
  byteLength: number;
};

function decodeDataChannelMessage(event: MessageEvent): DecodedDataChannelMessage | null {
  const text = z.string().safeParse(event.data);
  if (text.success) {
    return {
      text: text.data,
      encoding: "text",
      byteLength: new TextEncoder().encode(text.data).byteLength,
    };
  }

  const buffer = z.instanceof(ArrayBuffer).safeParse(event.data);
  if (buffer.success) {
    return {
      text: new TextDecoder().decode(buffer.data),
      encoding: "array_buffer",
      byteLength: buffer.data.byteLength,
    };
  }

  const view = z
    .custom<ArrayBufferView>((value) => ArrayBuffer.isView(value))
    .safeParse(event.data);
  if (view.success) {
    return {
      text: new TextDecoder().decode(
        new Uint8Array(view.data.buffer, view.data.byteOffset, view.data.byteLength),
      ),
      encoding: "array_buffer_view",
      byteLength: view.data.byteLength,
    };
  }

  return null;
}

export function createGeminiPeerConnector(options: GeminiPeerConnectorOptions) {
  const logger = (options.logger ?? NOOP_LOGGER).withScope("gemini");

  async function connectPeer(signal: AbortSignal = new AbortController().signal): Promise<void> {
    const interactionId = options.getInteractionId();
    const connection = options.getConnection();
    if (interactionId === null || connection === null || options.isClosed()) {
      return;
    }

    const nextPeerConnection = options.createPeerConnection();
    options.setPeerConnection(nextPeerConnection);
    nextPeerConnection.addTrack(connection.microphone, new MediaStream([connection.microphone]));
    nextPeerConnection.addEventListener("track", (event) => {
      const audioElement = options.getConnection()?.audioElement;
      if (audioElement === undefined || audioElement === null) {
        return;
      }

      audioElement.srcObject = event.streams[0] ?? new MediaStream([event.track]);
      void audioElement.play().catch(() => {});
    });
    nextPeerConnection.addEventListener("connectionstatechange", () => {
      if (
        options.getPeerConnection() === nextPeerConnection &&
        nextPeerConnection.connectionState === "failed" &&
        !options.isClosed() &&
        !options.isClosing()
      ) {
        logger.warn("gemini.peer.failed", { interactionId });
        options.onConnectionFailure();
      }
    });

    const eventChannels = new Set<RTCDataChannel>();
    let remoteEventChannel: RTCDataChannel | null = null;

    function selectEventChannel(): RTCDataChannel | null {
      if (remoteEventChannel?.readyState === "open") {
        return remoteEventChannel;
      }

      return [...eventChannels].find((channel) => channel.readyState === "open") ?? null;
    }

    function attachEventChannel(channel: RTCDataChannel, isRemote: boolean): void {
      if (eventChannels.has(channel)) {
        return;
      }

      if (channel.label !== "" && channel.label !== "events") {
        logger.warn("gemini.channel.unexpected", { label: channel.label });
        return;
      }

      eventChannels.add(channel);
      let hasLoggedBinaryMessage = false;
      if (isRemote) {
        remoteEventChannel = channel;
      }

      channel.addEventListener("message", (event) => {
        if (options.getPeerConnection() !== nextPeerConnection) {
          return;
        }

        const data = decodeDataChannelMessage(event);
        if (data === null) {
          logger.warn("gemini.channel.message.not_text", {
            objectTag: Object.prototype.toString.call(event.data),
            remote: isRemote,
          });
          return;
        }

        if (data.encoding !== "text" && !hasLoggedBinaryMessage) {
          hasLoggedBinaryMessage = true;
          logger.info("gemini.channel.message.decoded", {
            encoding: data.encoding,
            byteLength: data.byteLength,
            remote: isRemote,
          });
        }

        options.handleServerEvent(data.text);
      });
      channel.addEventListener("open", () => {
        if (options.getPeerConnection() !== nextPeerConnection) {
          return;
        }

        const activeChannel = selectEventChannel();
        if (activeChannel === null) {
          return;
        }

        options.setEventChannel(activeChannel);
        logger.info("gemini.channel.open", {
          interactionId,
          label: channel.label,
          remote: isRemote,
          activeRemote: activeChannel === remoteEventChannel,
        });

        if (options.isClosing()) {
          options.sendClosingEvent();
        } else {
          options.flushQueuedEvents(activeChannel);
        }
      });
      channel.addEventListener("close", () => {
        eventChannels.delete(channel);
        if (options.getPeerConnection() !== nextPeerConnection) {
          return;
        }

        const activeChannel = selectEventChannel();
        if (activeChannel !== null) {
          options.setEventChannel(activeChannel);
        }

        if (
          activeChannel === null &&
          !options.isClosed() &&
          !options.isClosing() &&
          !options.isReconnecting()
        ) {
          logger.warn("gemini.channel.closed", { interactionId, remote: isRemote });
          options.onEventChannelClose();
        }
      });

      if (isRemote) {
        logger.info("gemini.channel.remote", { interactionId, label: channel.label });
      }

      if (channel.readyState === "open") {
        const activeChannel = selectEventChannel();
        if (activeChannel !== null) {
          options.setEventChannel(activeChannel);
        }
      }
    }

    const localEventChannel = nextPeerConnection.createDataChannel("events");
    options.setEventChannel(localEventChannel);
    attachEventChannel(localEventChannel, false);
    nextPeerConnection.addEventListener("datachannel", (event) => {
      if (options.getPeerConnection() !== nextPeerConnection) {
        return;
      }

      attachEventChannel(event.channel, true);
    });

    await negotiatePeerConnection(
      nextPeerConnection,
      interactionId,
      options.apiKey,
      options.requestFetch,
      signal,
      logger,
    );
    await waitForChannelOpen(localEventChannel, signal);

    if (
      options.getPeerConnection() !== nextPeerConnection ||
      options.isClosed() ||
      signal.aborted
    ) {
      return;
    }

    if (options.isClosing()) {
      options.sendClosingEvent();
    } else {
      options.getVideoFrames()?.setTrack(options.getCameraTrack());
      const activeChannel = selectEventChannel();
      if (activeChannel !== null) {
        options.setEventChannel(activeChannel);
        options.flushQueuedEvents(activeChannel);
      }
    }
  }

  return { connectPeer };
}
