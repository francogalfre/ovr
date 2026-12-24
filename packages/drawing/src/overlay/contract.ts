import type { RefObject } from "react";

import type { Figure } from "@ovr/contracts/overlay/figures";
import type {
  Drawing,
  DrawingEntry,
  DrawingStore,
  ReferenceFrame,
} from "@ovr/contracts/overlay/drawing";
import type { OverlayItem } from "@ovr/contracts/overlay/schema";
import type { Logger, Span } from "@ovr/observability/schema";

import type {
  ArrowAim,
  CreatePath,
  DrawingPalette,
  MarkClaims,
  OverlayLookupRequest,
  OverlayToolDependencies,
} from "@ovr/drawing/overlay/schema";

export type ProjectionMetrics = {
  scale: number;
  offsetX: number;
  offsetY: number;
};

export type DrawingCanvasLoopRequest = {
  canvas: HTMLCanvasElement;
  videoElement: HTMLVideoElement;
  drawingStore: DrawingStore;
  isMirrored: boolean;
  palette: DrawingPalette;
  createPath: CreatePath;
  reducedMotionQuery: MediaQueryList;
};

export type DrawingCanvasLoop = DrawingCanvasLoopRequest & {
  aimsById: Map<string, ArrowAim>;
  animationFrameId: number | null;
  expirationTimeoutId: number | null;
  isStopped: boolean;
  isDrawing: boolean;
};

export type DrawingSceneRequest = {
  aimsById: Map<string, ArrowAim>;
  canvas: HTMLCanvasElement;
  videoElement: HTMLVideoElement;
  entries: readonly DrawingEntry[];
  isMirrored: boolean;
  devicePixelRatio: number;
  nowInMilliseconds: number;
  prefersReducedMotion: boolean;
  palette: DrawingPalette;
  createPath: CreatePath;
};

export type DrawingCanvasProps = {
  videoElement: RefObject<HTMLVideoElement | null>;
  drawingStore: DrawingStore;
  isMirrored: boolean;
};

export type DrawingWork = {
  shouldAnimate: boolean;
  nextTimeoutInMilliseconds: number | null;
};

export type DrawingStoreState = {
  entries: readonly DrawingEntry[];
  listeners: Set<() => void>;
  clock: () => number;
  referencesById: Map<string, ReferenceFrame>;
};

export type Replacement = {
  drawings: readonly Drawing[];
  reusedIds: readonly string[];
};

export type MarkedReport = {
  callId: string;
  isLate: boolean;
  secondsSinceCall: number;
};

export type LateMarks = {
  callId: string;
  items: readonly OverlayItem[];
  targets: readonly string[];
  shouldKeep: boolean;
  claims: MarkClaims;
  sequence: number;
  dependencies: OverlayToolDependencies;
  logger: Logger;
  span: Span;
  describeMarked: (isLate: boolean) => MarkedReport;
};

export type OverlayCall = LateMarks & {
  figures: readonly Figure[];
  droppedFigureCount: number;
  lookup: OverlayLookupRequest;
};

export type DrawingAddition = {
  drawings: readonly Drawing[];
  reference: ReferenceFrame | null;
  shouldKeep: boolean;
};
