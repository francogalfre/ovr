import type { RefObject } from "react";

import type { Logger } from "@ovr/observability/schema";

import type { Drawing, DrawingEntry, DrawingStore } from "@ovr/contracts/overlay/drawing";
import type { PixelSize } from "@ovr/contracts/overlay/schema";
import type { PointResponse } from "@ovr/contracts/point/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

export type OverlayDrawingBatch = {
  drawings: readonly Drawing[];
  missing: string[];
};

export type PixelBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type DrawingStoreState = {
  entries: readonly DrawingEntry[];
  listeners: Set<() => void>;
  clock: () => number;
};

export type DrawingPalette = {
  signal: string;
  error: string;
  umbra: string;
};

export type ProjectionRequest = {
  videoSize: PixelSize;
  canvasSize: PixelSize;
  isMirrored: boolean;
};

export type ProjectionMetrics = {
  scale: number;
  offsetX: number;
  offsetY: number;
};

export type DrawingSurface = {
  strokeStyle: string | CanvasGradient | CanvasPattern;
  fillStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  globalAlpha: number;
  save: () => void;
  restore: () => void;
  beginPath: () => void;
  closePath: () => void;
  moveTo: (x: number, y: number) => void;
  lineTo: (x: number, y: number) => void;
  quadraticCurveTo: (controlX: number, controlY: number, x: number, y: number) => void;
  arc: (
    x: number,
    y: number,
    radius: number,
    startAngle: number,
    endAngle: number,
    counterclockwise?: boolean,
  ) => void;
  stroke: () => void;
  fill: () => void;
  roundRect: (
    x: number,
    y: number,
    width: number,
    height: number,
    radii?: number | DOMPointInit | (number | DOMPointInit)[],
  ) => void;
  fillText: (text: string, x: number, y: number) => void;
  measureText: (text: string) => { width: number };
  translate: (x: number, y: number) => void;
  scale: (x: number, y: number) => void;
};

export type DrawingRenderContext = {
  surface: DrawingSurface;
  projection: ProjectionRequest;
  palette: DrawingPalette;
};

export type DrawingAppearance = {
  opacity: number;
  scale: number;
};

export type DrawingRenderRequest = {
  surface: DrawingSurface;
  projection: ProjectionRequest;
  palette: DrawingPalette;
  nowInMilliseconds: number;
  prefersReducedMotion: boolean;
};

export type DrawingCanvasLoopRequest = {
  canvas: HTMLCanvasElement;
  videoElement: HTMLVideoElement;
  drawingStore: DrawingStore;
  isMirrored: boolean;
  palette: DrawingPalette;
  reducedMotionQuery: MediaQueryList;
};

export type DrawingCanvasLoop = DrawingCanvasLoopRequest & {
  animationFrameId: number | null;
  expirationTimeoutId: number | null;
  isStopped: boolean;
  isDrawing: boolean;
};

export type DrawingSceneRequest = {
  canvas: HTMLCanvasElement;
  videoElement: HTMLVideoElement;
  entries: readonly DrawingEntry[];
  isMirrored: boolean;
  devicePixelRatio: number;
  nowInMilliseconds: number;
  prefersReducedMotion: boolean;
  palette: DrawingPalette;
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

export type OverlayCapture = (widthInPixels: number) => Promise<Blob>;

export type OverlayCaptureResult = {
  base64: string;
  sizeInBytes: number;
};

export type OverlayPointRequest = {
  provider: Provider;
  apiKey: string;
  image: string;
  labels: string[];
  parentSpanId?: string;
};

export type OverlayPointLookup = (request: OverlayPointRequest) => Promise<PointResponse>;

export type OverlayToolDependencies = {
  provider: Provider;
  apiKey: string;
  drawingStore: DrawingStore;
  capture: OverlayCapture;
  findPoints: OverlayPointLookup;
  logger?: Logger;
};
