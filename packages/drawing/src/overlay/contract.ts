import type { RefObject } from "react";

import type { DrawingEntry, DrawingStore, ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import type { ArrowAim, CreatePath, DrawingPalette } from "@ovr/drawing/overlay/schema";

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
