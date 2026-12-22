import { z } from "zod";

import type { Logger, Span } from "@ovr/observability/schema";

export const AnswerResponseSchema = z.object({ answer_sdp: z.string().min(1) });

export type DecodedDataChannelMessage = {
  text: string;
  encoding: "text" | "array_buffer" | "array_buffer_view";
  byteLength: number;
};

export type NegotiationRequest = {
  peerConnection: RTCPeerConnection;
  interactionId: string;
  apiKey: string;
  requestFetch: typeof fetch;
  signal: AbortSignal;
  logger: Logger;
};

export type AnswerRequest = {
  url: string;
  offerSdp: string;
  span: Span;
};

export type SessionDescriptionAnswer = {
  sdp: string;
  status: number;
};

export type PlayableAudio = Pick<HTMLAudioElement, "srcObject" | "play">;

export type RemoteAudio = {
  element: PlayableAudio;
  stream: MediaStream;
  logger: Logger;
};

export type Settle = (failure: Error | null) => void;

export type SettlementRequest = {
  timeoutInMilliseconds: number;
  timeoutMessage: string;
  subscribe: (settle: Settle, listenerSignal: AbortSignal) => void;
};

export type ChannelOpening = {
  channel: RTCDataChannel;
  signal: AbortSignal;
};

export type IceGathering = {
  peerConnection: RTCPeerConnection;
  signal: AbortSignal;
};
