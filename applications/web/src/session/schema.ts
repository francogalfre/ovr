import type { RoomState } from "@ovr/drawing/room/state";
import type { RefObject } from "react";

import type { LiveSession, LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { LiveSessionFactoryOptions } from "@ovr/live/session/factory";
import type { Logger } from "@ovr/observability/schema";
import type { InstructionDocuments } from "@ovr/shared/soul/schema";

import type {
  MicrophoneDevices,
  MicrophoneStream,
  MicrophoneTrack,
  UnlockableAudio,
  UnlockingContext,
} from "@/audio/schema";
import type {
  CameraChoice,
  CameraDevices,
  CameraDocument,
  CameraStatus,
  CameraStream,
  CameraTimers,
  StartedCamera,
} from "@/camera/schema";
import type { SessionEvent, SessionState } from "@/session/machine";

export type SessionSettings = {
  provider: Provider;
  apiKey: string;
  language: string;
};

export type PreparedValue<Value> =
  | { isReady: true; value: Value }
  | { isReady: false; error: Error };

export type PreparedSession<Stream extends CameraStream, Track extends MicrophoneTrack> = {
  camera: Promise<StartedCamera<Stream>> | null;
  microphone: Promise<PreparedValue<Track>>;
};

export type BrowserSessionLaunch = PreparedSession<MediaStream, MediaStreamTrack>;

export type PrepareSessionRequest<
  Stream extends CameraStream,
  Track extends MicrophoneTrack,
  AudioStream,
> = {
  cameraDevices: CameraDevices<Stream> | undefined;
  microphoneDevices: MicrophoneDevices<MicrophoneStream<Track>> | undefined;
  isTouchDevice: boolean;
  startRoom: (() => void) | null;
  audio: UnlockableAudio<AudioStream> | null;
  context: UnlockingContext<AudioStream>;
  logger: Logger;
};

export type MicrophoneStarterRequest<Track extends MicrophoneTrack> = {
  prepared: Promise<PreparedValue<Track>> | null;
  startDefault: () => Promise<Track>;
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
  | "dropped"
  | "generic";

export type NoticeBoardRequest = {
  timers: CameraTimers;
  show: (text: string) => void;
};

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

export type BrowserSessionPorts = Pick<
  SessionDependencies,
  "dispatch" | "showNotice" | "showFailure" | "readAudioElement" | "recordActivity" | "showMuted"
> & {
  readVideoElement: () => HTMLVideoElement | null;
  readCameraGeneration: () => number;
  isCameraStarting: () => boolean;
};

export type CameraBoundRequest = {
  toolName: string;
  camera: Pick<BrowserSessionPorts, "readCameraGeneration" | "isCameraStarting">;
  answer: (isSameCamera: () => boolean) => Promise<LiveToolOutput>;
};

export type FailurePattern = {
  failure: SessionFailure;
  pattern: RegExp;
};

export type SessionCamera = {
  hasCamera: boolean;
  canSwitchCamera: boolean;
  isCameraEnabled: boolean;
  isCameraInterrupted: boolean;
  isMirrored: boolean;
  cameraTrack: MediaStreamTrack | null;
  cameraChoice: CameraChoice;
  cameraStatus: CameraStatus;
  hasSwitchFailed: boolean;
  updateCameraTrack: (track: MediaStreamTrack | null) => void;
  reportCameraStatus: (status: CameraStatus) => void;
  switchCamera: (beforeRelease?: (next: CameraChoice) => void) => void;
  releaseCamera: () => void;
  toggleCamera: () => void;
  readCameraGeneration: () => number;
  isCameraStarting: () => boolean;
};

export type CameraSharingRequest = {
  track: MediaStreamTrack | null;
  isCameraEnabled: boolean;
  isSessionActive: boolean;
  isSpeaking: boolean;
  isCameraInterrupted: boolean;
};

export type CameraSharing = {
  sharedTrack: MediaStreamTrack | null;
  isCameraPaused: boolean;
  recordActivity: () => void;
};

export type SessionActions = {
  stopSession: () => void;
  toggleMute: () => void;
};

export type SessionActionsRequest = {
  controller: SessionController;
  isMuted: boolean;
};

export type SessionEffectsRequest = MarkTrackingRequest & {
  openCameraTrack: MediaStreamTrack | null;
  controller: SessionController;
};

export type ScreenWakeLock = {
  request: (type: "screen") => Promise<ScreenWakeSentinel>;
};

export type ScreenWakeHolder = {
  sentinel: ScreenWakeSentinel | null;
  isPending: boolean;
  isStopped: boolean;
};

export type ScreenWakeSentinel = {
  readonly released: boolean;
  release: () => Promise<void>;
};

export type ScreenAwakeRequest = {
  wakeLock: ScreenWakeLock | undefined;
  document: CameraDocument;
  logger: Logger;
};

export type Session = SessionCamera &
  Omit<CameraSharing, "recordActivity"> & {
    state: SessionState;
    notice: string;
    retrySession: () => void;
    failure: SessionFailure | null;
    isMuted: boolean;
    videoElementRef: RefObject<HTMLVideoElement | null>;
    stopSession: () => void;
    toggleMute: () => void;
    resumeCamera: () => void;
    room: RoomState;
  };

export type ReportingPorts = Pick<
  BrowserSessionPorts,
  | "dispatch"
  | "showNotice"
  | "showFailure"
  | "recordActivity"
  | "showMuted"
  | "readCameraGeneration"
  | "isCameraStarting"
>;
