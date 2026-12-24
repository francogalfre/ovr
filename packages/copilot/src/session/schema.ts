import type { LiveSession, LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { LiveSessionFactoryOptions } from "@ovr/live/session/factory";
import type { Logger } from "@ovr/observability/schema";
import type { InstructionDocuments } from "@ovr/shared/soul/schema";
import type { SessionEvent } from "@ovr/copilot/session/machine";

export type SessionSettings = {
  provider: Provider;
  apiKey: string;
  language: string;
};

export type SessionFailure =
  | "invalidKey"
  | "noModelAccess"
  | "limit"
  | "dailyQuota"
  | "noCredit"
  | "unreachable"
  | "expired"
  | "rejectedSetup"
  | "microphoneDenied"
  | "microphoneMissing"
  | "insecure"
  | "dropped"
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
  watchMicrophone: (track: MediaStreamTrack, onSpeech: () => void) => () => void;
  showMuted: (isMuted: boolean) => void;
  readTaskContext: () => string | null;
  readMemoryContext: () => string | null;
  endTask: () => void;
  forgetSearchView: () => void;
  forgetShownHands: () => void;
  dispatch: (event: SessionEvent) => void;
  showNotice: (text: string) => void;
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
  isMuted: boolean;
  stopVoiceWatch: (() => void) | null;
  redrawStep: (() => void) | null;
};

export type SessionController = {
  start: (settings: SessionSettings) => Promise<void>;
  stop: () => void;
  shareCamera: (track: MediaStreamTrack | null) => void;
  setMuted: (isMuted: boolean) => void;
  redrawStep: () => void;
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

export type CameraLiveness = {
  readCameraGeneration: () => number;
  isCameraStarting: () => boolean;
};

export type CameraBoundRequest = {
  toolName: string;
  camera: CameraLiveness;
  answer: (isSameCamera: () => boolean) => Promise<LiveToolOutput>;
};

export type FailurePattern = {
  failure: SessionFailure;
  pattern: RegExp;
};
