export type CameraFacing = "user" | "environment";

export type CameraStatus = "starting" | "live" | "denied" | "failed" | "missing" | "insecure";

export type CameraChoice = {
  facing: CameraFacing;
  deviceId: string | null;
  isExact: boolean;
};

export type LabeledCameraTrack = {
  label: string;
  getSettings: () => CameraSettings;
};

export type WatchedCameraTrack = {
  readonly readyState: string;
  readonly muted: boolean;
  addEventListener: (eventName: string, listener: () => void) => void;
  removeEventListener: (eventName: string, listener: () => void) => void;
};

export type CameraWatchRequest = {
  track: WatchedCameraTrack;
  document: CameraDocument;
  readTime: () => number;
  reopen: () => void;
  giveUp: () => void;
  reportInterruption: (isInterrupted: boolean) => void;
};

export type CameraFailureWatchRequest = Pick<CameraWatchRequest, "document" | "reopen">;

export type CameraSettings = {
  facingMode?: string;
  deviceId?: string;
};

export type CameraSelection = {
  current: CameraChoice;
  previous: CameraChoice | null;
  status: CameraStatus;
  hasSwitchFailed: boolean;
};

export type CameraSelectionEvent =
  | { type: "switch"; next: CameraChoice }
  | { type: "status"; status: CameraStatus }
  | { type: "dismiss" }
  | { type: "reopen" };

export type CameraList = {
  enumerateDevices: () => Promise<readonly { kind: string; deviceId: string }[]>;
};

export type CameraTrack = {
  stop: () => void;
};

export type CameraStream = {
  getTracks: () => CameraTrack[];
};

export type CameraDevices<Stream extends CameraStream> = {
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<Stream>;
};

export type CameraStreamRequest<Stream extends CameraStream> = {
  mediaDevices: CameraDevices<Stream>;
  choice: CameraChoice;
};

export type StartedCamera<Stream> =
  | { isReady: true; stream: Stream }
  | { isReady: false; status: CameraStatus };

export type CameraGestureRequest<Stream extends CameraStream> = {
  mediaDevices: CameraDevices<Stream> | undefined;
  choice: CameraChoice;
};

export type CameraPreviewRequest<Stream extends CameraStream> = {
  mediaDevices: CameraDevices<Stream> | undefined;
  choice: CameraChoice;
  startedCamera?: Promise<StartedCamera<Stream>> | null;
  showStream: (stream: Stream) => void;
  reportStatus: (status: CameraStatus) => void;
};

export type CameraDocument = {
  readonly hidden: boolean;
  addEventListener: (eventName: string, listener: () => void) => void;
  removeEventListener: (eventName: string, listener: () => void) => void;
};

export type CameraTimers = {
  scheduleTimeout: (callback: () => void, delayInMilliseconds: number) => number;
  cancelTimeout: (timerId: number) => void;
};

export type CameraVideoRequest<Track> = {
  track: Track;
  document: CameraDocument;
  timers: CameraTimers;
  reportCameraTrack: (track: Track | null) => void;
  idleTimeoutInMilliseconds?: number;
};

export type CameraVideoControls = {
  recordQuestion: () => void;
  setSpeaking: (isSpeaking: boolean) => void;
  close: () => void;
};

export type CameraVideoState = {
  isClosed: boolean;
  isCameraIdle: boolean;
  isSpeaking: boolean;
  hasReportedTrack: boolean;
  isTrackShared: boolean;
  timeoutId: number | undefined;
};

export type CameraCanvasContext = {
  drawImage: (image: ImageBitmap, dx: number, dy: number, dw: number, dh: number) => void;
};

export type CameraCanvas = {
  width: number;
  height: number;
  getContext: (contextId: "2d") => CameraCanvasContext | null;
  toBlob: (callback: (blob: Blob | null) => void, type: string, quality: number) => void;
};

export type CameraCaptureEnvironment = {
  createBitmap: () => Promise<ImageBitmap>;
  createCanvas: () => CameraCanvas;
};

export type CameraDimensions = {
  widthInPixels: number;
  heightInPixels: number;
};

export type LiveVideoTrack = Pick<MediaStreamTrack, "readyState" | "muted">;

export type LiveVideoSource = {
  srcObject: { getVideoTracks: () => LiveVideoTrack[] } | MediaProvider | null;
};
