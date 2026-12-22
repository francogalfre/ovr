import type { RefObject } from "react";

import type { LiveSession, LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { LiveSessionFactoryOptions } from "@ovr/live/session/factory";
import type { Logger } from "@ovr/observability/schema";
import type { InstructionDocuments } from "@ovr/shared/soul/schema";

import type { CameraChoice, CameraDocument, CameraStatus } from "@/camera/schema";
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
  | "microphoneMissing"
  | "insecure"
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
  recordActivity: () => void;
  dispatch: (event: SessionEvent) => void;
  showCaption: (caption: string) => void;
  showFailure: (failure: SessionFailure | null) => void;
};

export type SessionResources = {
  attempt: number;
  liveSession: LiveSession | null;
  unsubscribe: (() => void) | null;
  microphoneTrack: MediaStreamTrack | null;
  sourceCameraTrack: MediaStreamTrack | null;
  sessionCameraTrack: MediaStreamTrack | null;
  isMuted: boolean;
};

export type SessionController = {
  start: (settings: SessionSettings) => Promise<void>;
  stop: () => void;
  shareCamera: (track: MediaStreamTrack | null) => void;
  setMuted: (isMuted: boolean) => void;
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
  "dispatch" | "showCaption" | "showFailure" | "readAudioElement" | "recordActivity"
> & {
  readVideoElement: () => HTMLVideoElement | null;
  readCameraGeneration: () => number;
};

export type FailurePattern = {
  failure: SessionFailure;
  pattern: RegExp;
};

export type SessionCamera = {
  hasCamera: boolean;
  canSwitchCamera: boolean;
  isCameraEnabled: boolean;
  isMirrored: boolean;
  cameraTrack: MediaStreamTrack | null;
  cameraChoice: CameraChoice;
  cameraStatus: CameraStatus;
  hasSwitchFailed: boolean;
  updateCameraTrack: (track: MediaStreamTrack | null) => void;
  reportCameraStatus: (status: CameraStatus) => void;
  switchCamera: () => void;
  toggleCamera: () => void;
  readCameraGeneration: () => number;
};

export type CameraSharingRequest = {
  track: MediaStreamTrack | null;
  isCameraEnabled: boolean;
  isSessionActive: boolean;
};

export type CameraSharing = {
  sharedTrack: MediaStreamTrack | null;
  isCameraPaused: boolean;
  recordActivity: () => void;
};

export type SessionActions = {
  isMuted: boolean;
  toggleSession: () => void;
  toggleMute: () => void;
};

export type SessionActionsRequest = {
  controller: SessionController;
  audioElementRef: RefObject<HTMLAudioElement | null>;
  settings: SessionSettings;
  isSessionActive: boolean;
};

export type SessionEffectsRequest = MarkTrackingRequest & {
  controller: SessionController;
};

export type ScreenWakeLock = {
  request: (type: "screen") => Promise<{ release: () => Promise<void> }>;
};

export type ScreenAwakeRequest = {
  wakeLock: ScreenWakeLock | undefined;
  document: CameraDocument;
  logger: Logger;
};

export type Session = SessionCamera &
  Omit<CameraSharing, "recordActivity"> & {
    state: SessionState;
    caption: string;
    failure: SessionFailure | null;
    isMuted: boolean;
    videoElementRef: RefObject<HTMLVideoElement | null>;
    audioElementRef: RefObject<HTMLAudioElement | null>;
    toggleSession: () => void;
    toggleMute: () => void;
    resumeCamera: () => void;
  };

export type ReportingPorts = Pick<
  BrowserSessionPorts,
  "dispatch" | "showCaption" | "showFailure" | "recordActivity" | "readCameraGeneration"
>;
