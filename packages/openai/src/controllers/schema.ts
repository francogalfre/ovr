import type { LiveSessionConnection, LiveTranscript } from "@ovr/contracts/live/contract";
import type { LiveEvents } from "@ovr/contracts/live/schema";
import type { Logger } from "@ovr/observability/schema";

import type { TranscriptFragment } from "@ovr/openai/events/schema";
import type { OpenAILiveSessionOptions } from "@ovr/openai/options";
import type { PeerLink, SpeechMonitor } from "@ovr/openai/peer/schema";
import type { PendingToolCalls } from "@ovr/openai/tools/schema";

export type StartGate = {
  started: Promise<void>;
  open: () => void;
  fail: (error: Error) => void;
};

export type ConnectionAttempt = {
  link: PeerLink;
  cancellation: AbortController;
  gate: StartGate;
  speech: SpeechMonitor;
  toolCalls: PendingToolCalls;
  remoteStream: MediaStream | null;
  isStarted: boolean;
  hasAnnouncedCamera: boolean;
};

export type SessionRuntime = {
  options: OpenAILiveSessionOptions;
  events: LiveEvents;
  logger: Logger;
  groupTranscript: (fragment: TranscriptFragment) => LiveTranscript;
  contexts: string[];
  resumeContext: string | null;
  connection: LiveSessionConnection | null;
  camera: MediaStreamTrack | null;
  attempt: ConnectionAttempt | null;
  closeTimeoutId: ReturnType<typeof setTimeout> | null;
  hasReconnected: boolean;
  isClosing: boolean;
  isClosed: boolean;
};
