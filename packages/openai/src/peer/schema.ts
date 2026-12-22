import type { Logger } from "@ovr/observability/schema";

import type { LiveEvents } from "@ovr/contracts/live/schema";

export type AudioLevelMeter = {
  readLevel: () => number;
  close: () => void;
};

export type CreateAudioLevelMeter = (stream: MediaStream) => AudioLevelMeter;

export type SpeechMonitorRequest = {
  events: LiveEvents;
  createMeter: CreateAudioLevelMeter;
  pollIntervalInMilliseconds: number;
};

export type SpeechMonitor = {
  listen: (stream: MediaStream) => void;
  hear: (source: "user" | "model") => void;
  stop: () => void;
};

export type PeerLinkRequest = {
  createPeerConnection: () => RTCPeerConnection;
  microphone: MediaStreamTrack;
};

export type PeerLink = {
  peer: RTCPeerConnection;
  channel: RTCDataChannel;
  cameraSender: RTCRtpSender;
};

export type CameraAttachment = {
  sender: RTCRtpSender;
  track: MediaStreamTrack | null;
  logger: Logger;
};

export type RemoteAudio = {
  element: HTMLAudioElement | null;
  stream: MediaStream;
  logger: Logger;
};
