import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { Drawing, DrawingStore } from "@ovr/contracts/overlay/drawing";

export type GrayFrame = PixelSize & {
  pixels: Uint8Array<ArrayBuffer>;
};

export type GrayPatch = {
  width: number;
  height: number;
  pixels: Uint8Array;
};

export type TrackingRole = "center" | "from" | "to";

export type DrawingTarget = {
  id: string;
  role: TrackingRole;
  point: NormalizedPoint;
};

export type PatchTemplate = {
  targetId: string;
  drawingId: string;
  role: TrackingRole;
  patch: GrayPatch;
  center: PixelPoint;
};

export type PatchMatch = {
  center: PixelPoint;
  confidence: number;
};

export type TrackingUpdate = {
  drawingId: string;
  drawing: Drawing;
  isVisible: boolean;
};

export type TrackingEngine = {
  addDrawing: (drawing: Drawing) => void;
  removeDrawing: (drawingId: string) => void;
  processFrame: (frame: GrayFrame) => readonly TrackingUpdate[];
};

export type TrackingEngineState = {
  drawings: Map<string, Drawing>;
  templatesByDrawingId: Map<string, PatchTemplate[]>;
};

export type TrackingWorkerCommand =
  | { type: "register"; drawing: Drawing }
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

export type PointingRequest = {
  drawingId: string;
  drawing: Drawing;
};

export type TrackingSessionRequest = {
  drawingStore: DrawingStore;
  worker: TrackingWorker;
  captureFrame: () => GrayFrame | null;
  requestPoint: (request: PointingRequest) => void;
  schedule: (task: () => void, intervalInMilliseconds: number) => () => void;
  nowInMilliseconds: () => number;
};

export type VideoTrackingRequest = {
  drawingStore: DrawingStore;
  videoElement: HTMLVideoElement;
  requestPoint: (request: PointingRequest) => void;
};

export type TrackingRuntime = TrackingSessionRequest & {
  drawingsById: Map<string, Drawing>;
  pointRetry: PointRetry;
};

export type PointRetryRequest = {
  requestPoint: (request: PointingRequest) => void;
  nowInMilliseconds: () => number;
};

export type PointRetry = {
  requestIfAllowed: (drawing: Drawing) => void;
  forgetDrawing: (drawingId: string) => void;
};
