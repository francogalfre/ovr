import type { RefObject } from "react";

import type { LiveSession, LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { LiveSessionFactoryOptions } from "@ovr/live/session/factory";
import type { Logger } from "@ovr/observability/schema";
import type { InstructionDocuments } from "@ovr/shared/soul/schema";

import type { SessionEvent, SessionState } from "@/session/machine";

export type SessionSettings = {
  provider: Provider;
  apiKey: string;
  language: string;
};

export type RelocationSettings = Omit<SessionSettings, "language">;

export type MarkTrackingRequest = {
  isSessionActive: boolean;
  cameraTrack: MediaStreamTrack | null;
  settings: RelocationSettings;
  videoElementRef: RefObject<HTMLVideoElement | null>;
};

export type SessionFailure =
  | "invalidKey"
  | "noModelAccess"
  | "limit"
  | "microphoneDenied"
  | "generic";

export type SessionToolRequest = {
  toolCall: LiveToolCall;
  settings: SessionSettings;
  sessionId: string;
  isCurrentSession: () => boolean;
};

export type SessionDependencies = {
  documents: InstructionDocuments;
  startMicrophone: () => Promise<MediaStreamTrack>;
  createSession: (options: LiveSessionFactoryOptions) => LiveSession;
  createSessionIdentifier: () => string;
  createLogger: (settings: SessionSettings, sessionId: string) => Logger;
  answerTool: (request: SessionToolRequest) => Promise<LiveToolOutput>;
  readAudioElement: () => HTMLAudioElement | null;
  clearDrawings: () => void;
  readTaskContext: () => string | null;
  endTask: () => void;
  dispatch: (event: SessionEvent) => void;
  showCaption: (caption: string) => void;
  showFailure: (failure: SessionFailure | null) => void;
};

export type SessionResources = {
  attempt: number;
  liveSession: LiveSession | null;
  sessionId: string;
  unsubscribe: (() => void) | null;
  microphoneTrack: MediaStreamTrack | null;
  sourceCameraTrack: MediaStreamTrack | null;
  sessionCameraTrack: MediaStreamTrack | null;
};

export type SessionController = {
  start: (settings: SessionSettings) => Promise<void>;
  stop: () => void;
  shareCamera: (track: MediaStreamTrack | null) => void;
  dispose: () => void;
};

export type SessionListenerRequest = {
  liveSession: LiveSession;
  settings: SessionSettings;
  sessionId: string;
  dependencies: SessionDependencies;
  isCurrentSession: () => boolean;
  fail: (failure: SessionFailure) => void;
  end: () => void;
};

export type BrowserSessionPorts = Pick<
  SessionDependencies,
  "dispatch" | "showCaption" | "showFailure" | "readAudioElement"
> & {
  readVideoElement: () => HTMLVideoElement | null;
};

export type FailurePattern = {
  failure: SessionFailure;
  pattern: RegExp;
};

export type SessionCamera = {
  hasCamera: boolean;
  isCameraEnabled: boolean;
  sharedTrack: MediaStreamTrack | null;
  updateCameraTrack: (track: MediaStreamTrack | null) => void;
  toggleCamera: () => void;
};

export type Session = SessionCamera & {
  state: SessionState;
  caption: string;
  failure: SessionFailure | null;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  audioElementRef: RefObject<HTMLAudioElement | null>;
  toggleSession: () => void;
};

export type ReportingPorts = Pick<BrowserSessionPorts, "dispatch" | "showCaption" | "showFailure">;
