import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { Drawing, DrawingStore, ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { Logger } from "@ovr/observability/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { OverlayCapture, OverlayPointLookup } from "@ovr/drawing/overlay/schema";

export type GrayFrame = ReferenceFrame;

export type GrayPatch = ReferenceFrame;

export type TrackingRole = "center" | "from" | "to";

export type DrawingTarget = {
  id: string;
  role: TrackingRole;
  point: NormalizedPoint;
  patchPoints?: readonly NormalizedPoint[];
};

export type PatchTemplate = {
  role: TrackingRole;
  patch: GrayPatch;
  center: PixelPoint;
  offset: PixelPoint;
};

export type PreparedPatch = {
  width: number;
  height: number;
  stride: number;
  values: Float32Array;
  energy: number;
};

export type SearchFrames = {
  full: GrayFrame;
  small: GrayFrame | null;
};

export type PatchMatch = {
  center: PixelPoint;
  confidence: number;
};

export type TrackingUpdate = {
  drawingId: string;
  drawing: Drawing;
  isVisible: boolean;
  registrationId: number;
  matchedShare: number;
};

export type TrackingEngine = {
  addDrawing: (drawing: Drawing, reference?: GrayFrame | null, registrationId?: number) => void;
  removeDrawing: (drawingId: string) => void;
  processFrame: (frame: GrayFrame) => readonly TrackingUpdate[];
};

export type Pose = {
  cosine: number;
  sine: number;
  x: number;
  y: number;
};

export type PointPair = {
  from: PixelPoint;
  to: PixelPoint;
};

export type PatchObservation = {
  patch: TrackedPatch;
  pair: PointPair;
  isWide: boolean;
  confidence: number;
};

export type SourceCrop = GrayPatch & {
  left: number;
  top: number;
};

export type TrackedPatch = {
  center: PixelPoint;
  source: SourceCrop;
  template: GrayPatch;
  warpedBy: Pose;
};

export type PatchTemplateFor = (patch: TrackedPatch) => GrayPatch;

export type PatchFollow = {
  pose: Pose;
  observations: readonly PatchObservation[];
};

export type PatchSearch = {
  frames: SearchFrames;
  patch: TrackedPatch;
  template: GrayPatch;
  expected: PixelPoint;
  radius: number;
  minimumConfidence: number;
};

export type PatchCluster = {
  role: TrackingRole;
  target: PixelPoint;
  main: TrackedPatch;
  others: TrackedPatch[];
  pose: Pose;
  reportedPose: Pose;
  motion: PixelPoint;
  blurStartedAtInMilliseconds: number | null;
  matchedShare: number;
};

export type PatchExtent = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  ring: readonly PixelPoint[] | null;
};

export type TrackedDrawing = {
  drawing: Drawing;
  reference: Drawing;
  clusters: PatchCluster[] | null;
  frameSize: PixelSize;
  lostFrameCount: number;
  lastSeenAtInMilliseconds: number;
  isVisible: boolean;
  registrationId: number;
  reportedMatchedShare: number;
};

export type TrackingWorkerCommand =
  | {
      type: "register";
      drawing: Drawing;
      reference: GrayFrame | null;
      registrationId: number;
    }
  | { type: "unregister"; drawingId: string }
  | { type: "frame"; frame: GrayFrame };

export type TrackingWorkerResponse = {
  type: "tracked";
  updates: readonly TrackingUpdate[];
};

export type TrackingWorker = {
  postMessage: (command: TrackingWorkerCommand, options?: StructuredSerializeOptions) => void;
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<TrackingWorkerResponse>) => void,
  ) => void;
  removeEventListener: (
    type: "message",
    listener: (event: MessageEvent<TrackingWorkerResponse>) => void,
  ) => void;
  terminate: () => void;
};

export type Relocation = {
  drawing: Drawing;
  reference: GrayFrame;
};

export type RelocationDependencies = {
  provider: Provider;
  apiKey: string;
  capture: OverlayCapture;
  captureReference: () => GrayFrame | null;
  findPoints: OverlayPointLookup;
  logger: Logger;
};

export type TrackingSessionRequest = {
  drawingStore: DrawingStore;
  worker: TrackingWorker;
  captureFrame: () => GrayFrame | null;
  requestPoint: (drawing: Drawing) => Promise<Relocation | null>;
  schedule: (task: () => void, intervalInMilliseconds: number) => () => void;
  nowInMilliseconds: () => number;
};

export type VideoTrackingRequest = {
  drawingStore: DrawingStore;
  videoElement: HTMLVideoElement;
  requestPoint: (drawing: Drawing) => Promise<Relocation | null>;
};

export type TrackingRuntime = TrackingSessionRequest & {
  drawingsById: Map<string, Drawing>;
  trackedIds: Set<string>;
  lostIds: Set<string>;
  registrationById: Map<string, number>;
  nextRegistrationId: number;
  isFrameInFlight: boolean;
  isStopped: boolean;
  pointRetry: PointRetry;
};

export type PointRetryRequest = {
  requestPoint: (drawing: Drawing) => Promise<void>;
  nowInMilliseconds: () => number;
};

export type PointRetryState = {
  lostSinceById: Map<string, number>;
  attemptCountById: Map<string, number>;
  lastRequestAtInMilliseconds: number;
  isRequestInFlight: boolean;
};

export type PointRetry = {
  considerLostDrawing: (drawing: Drawing) => void;
  forgetLoss: (drawingId: string) => void;
  forgetDrawing: (drawingId: string) => void;
};
