import type { LiveSessionConnection, JsonObject } from "@ovr/contracts/live/contract";
import type { LiveEvents } from "@ovr/contracts/live/schema";
import type { Logger } from "@ovr/observability/schema";

import type { GeminiInteractionsOptions } from "@ovr/gemini/options";
import type { CameraFrames, CameraFramesFactory } from "@ovr/gemini/video/schema";

export type GeminiClosingEvent = "interaction.complete" | "interaction.cancel";

export type GeminiSessionRuntime = {
  options: GeminiInteractionsOptions;
  events: LiveEvents;
  logger: Logger;
  interactionBody: JsonObject;
  requestFetch: typeof fetch;
  createPeerConnection: () => RTCPeerConnection;
  createVideoFrames: CameraFramesFactory;
  pendingToolNames: Map<string, string>;
  queuedEvents: JsonObject[];
  connection: LiveSessionConnection | null;
  camera: MediaStreamTrack | null;
  interactionId: string | null;
  peerConnection: RTCPeerConnection | null;
  eventChannel: RTCDataChannel | null;
  videoFrames: CameraFrames | null;
  reconnecting: Promise<void> | null;
  setupAbortController: AbortController | null;
  setupTimeoutId: ReturnType<typeof setTimeout> | null;
  closeTimeoutId: ReturnType<typeof setTimeout> | null;
  closingEvent: GeminiClosingEvent;
  isClosingEventSent: boolean;
  isClosing: boolean;
  isClosed: boolean;
};

export type PeerRequest = {
  handleServerEvent: (data: string) => void;
  signal: AbortSignal;
};

export type PeerAttempt = {
  peerConnection: RTCPeerConnection;
  interactionId: string;
  eventChannels: Set<RTCDataChannel>;
  remoteEventChannel: RTCDataChannel | null;
  handleServerEvent: (data: string) => void;
};

export type ChannelAttachment = {
  channel: RTCDataChannel;
  isRemote: boolean;
  hasLoggedBinaryMessage: boolean;
};

export type SessionConnectRequest = {
  connection: LiveSessionConnection;
  handleServerEvent: (data: string) => void;
};
