import { z } from "zod";

import type { LiveSessionConnection } from "@/live/contract";
import { negotiatePeerConnection, waitForChannelOpen } from "@/live/gemini/interactions/transport";
import type { CameraFrames } from "@/live/gemini/video/schema";

export type GeminiPeerConnectorOptions = {
  apiKey: string;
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

export function createGeminiPeerConnector(options: GeminiPeerConnectorOptions) {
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
        options.onConnectionFailure();
      }
    });

    const nextEventChannel = nextPeerConnection.createDataChannel("events");
    options.setEventChannel(nextEventChannel);
    nextEventChannel.addEventListener("message", (event) => {
      if (options.getEventChannel() !== nextEventChannel) {
        return;
      }

      const data = z.string().safeParse(event.data);
      if (data.success) {
        options.handleServerEvent(data.data);
      }
    });
    nextEventChannel.addEventListener("close", () => {
      if (
        options.getEventChannel() === nextEventChannel &&
        !options.isClosed() &&
        !options.isClosing() &&
        !options.isReconnecting()
      ) {
        options.onEventChannelClose();
      }
    });
    nextEventChannel.addEventListener("open", () => {
      if (options.getEventChannel() !== nextEventChannel) {
        return;
      }

      if (options.isClosing()) {
        options.sendClosingEvent();
      } else {
        options.flushQueuedEvents(nextEventChannel);
      }
    });

    await negotiatePeerConnection(
      nextPeerConnection,
      interactionId,
      options.apiKey,
      options.requestFetch,
      signal,
    );
    await waitForChannelOpen(nextEventChannel, signal);

    if (options.getEventChannel() !== nextEventChannel || options.isClosed() || signal.aborted) {
      return;
    }

    if (options.isClosing()) {
      options.sendClosingEvent();
    } else {
      options.getVideoFrames()?.setTrack(options.getCameraTrack());
      options.flushQueuedEvents(nextEventChannel);
    }
  }

  return { connectPeer };
}
