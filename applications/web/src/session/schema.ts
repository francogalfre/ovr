import type { RefObject } from "react";

import type { RoomState } from "@ovr/drawing/room/state";
import type {
  SessionController,
  SessionDependencies,
  SessionFailure,
  SessionSettings,
} from "@ovr/copilot/session/schema";
import type { SessionState } from "@ovr/copilot/session/machine";
import type { Logger } from "@ovr/observability/schema";
import type {
  MicrophoneDevices,
  MicrophoneStream,
  MicrophoneTrack,
  UnlockableAudio,
  UnlockingContext,
} from "@ovr/copilot/audio/schema";

import type {
  CameraChoice,
  CameraDevices,
  CameraDocument,
  CameraStatus,
  CameraStream,
  CameraTimers,
  StartedCamera,
} from "@/camera/schema";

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

export type NoticeBoardRequest = {
  timers: CameraTimers;
  show: (text: string) => void;
};

export type BrowserSessionPorts = Pick<
  SessionDependencies,
  "dispatch" | "showNotice" | "showFailure" | "readAudioElement" | "recordActivity" | "showMuted"
> & {
  readVideoElement: () => HTMLVideoElement | null;
  readCameraGeneration: () => number;
  isCameraStarting: () => boolean;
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
