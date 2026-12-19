import type { RefObject } from "react";
import { z } from "zod";

import type { Logger } from "@ovr/observability/schema";

import { MAXIMUM_OVERLAY_ITEM_COUNT, MINIMUM_OVERLAY_ITEM_COUNT } from "@/overlay/limits";
import type { PointResponse } from "@/point/schema";

export const DrawingStyleSchema = z.enum(["normal", "error"]);

export const DrawingKindSchema = z.enum(["ring", "arrow", "box", "label"]);

export type DrawingStyle = z.infer<typeof DrawingStyleSchema>;

export type DrawingKind = z.infer<typeof DrawingKindSchema>;

export type NormalizedPoint = {
  x: number;
  y: number;
};

export type NormalizedBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PixelSize = {
  width: number;
  height: number;
};

export type PixelPoint = {
  x: number;
  y: number;
};

export type PixelBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type DrawingBase = {
  id: string;
  style: DrawingStyle;
  target: string;
};

export type RingDrawing = DrawingBase & {
  kind: "ring";
  center: NormalizedPoint;
};

export type ArrowDrawing = DrawingBase & {
  kind: "arrow";
  toTarget: string;
  from: NormalizedPoint;
  to: NormalizedPoint;
};

export type BoxDrawing = DrawingBase & {
  kind: "box";
  box: NormalizedBox;
};

export type LabelDrawing = DrawingBase & {
  kind: "label";
  point: NormalizedPoint;
  text: string;
};

export type Drawing = RingDrawing | ArrowDrawing | BoxDrawing | LabelDrawing;

export type DrawingEntry = {
  drawing: Drawing;
  createdAtInMilliseconds: number;
  expiresAtInMilliseconds: number | null;
  isVisible: boolean;
};

export type DrawingStore = {
  addDrawing: (drawing: Drawing) => void;
  updateDrawing: (drawing: Drawing) => void;
  hideDrawing: (id: string) => void;
  keepDrawing: (id: string) => void;
  removeDrawing: (id: string) => void;
  removeExpiredDrawings: (nowInMilliseconds: number) => void;
  getDrawings: () => readonly DrawingEntry[];
  subscribe: (listener: () => void) => () => void;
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

export type DrawingPalette = {
  signal: string;
  error: string;
  umbra: string;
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

export type DrawingStoreState = {
  entries: readonly DrawingEntry[];
  listeners: Set<() => void>;
  clock: () => number;
};

const shortTextSchema = z.string().trim().min(1);

export const OverlayItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("ring"),
    target: shortTextSchema,
    style: DrawingStyleSchema.default("normal"),
  }),
  z.object({
    kind: z.literal("arrow"),
    target: shortTextSchema,
    to: shortTextSchema,
    style: DrawingStyleSchema.default("normal"),
  }),
  z.object({
    kind: z.literal("box"),
    target: shortTextSchema,
    style: DrawingStyleSchema.default("normal"),
  }),
  z.object({
    kind: z.literal("label"),
    target: shortTextSchema,
    text: shortTextSchema,
    style: DrawingStyleSchema.default("normal"),
  }),
]);

export const OverlayArgumentsSchema = z.object({
  items: z.array(OverlayItemSchema).min(MINIMUM_OVERLAY_ITEM_COUNT).max(MAXIMUM_OVERLAY_ITEM_COUNT),
});

export type OverlayItem = z.infer<typeof OverlayItemSchema>;
export type RingOverlayItem = Extract<OverlayItem, { kind: "ring" }>;
export type ArrowOverlayItem = Extract<OverlayItem, { kind: "arrow" }>;
export type BoxOverlayItem = Extract<OverlayItem, { kind: "box" }>;
export type LabelOverlayItem = Extract<OverlayItem, { kind: "label" }>;
export type OverlayArguments = z.infer<typeof OverlayArgumentsSchema>;

export type OverlayOutput = {
  drawn: string[];
  missing: string[];
};

export type OverlayDrawingBatch = {
  drawings: Drawing[];
  missing: string[];
};

export type OverlayCapture = (widthInPixels: number) => Promise<Blob>;

export type OverlayCaptureResult = {
  base64: string;
  sizeInBytes: number;
};

export type OverlayPointRequest = {
  apiKey: string;
  image: string;
  labels: string[];
  parentSpanId?: string;
};

export type OverlayPointLookup = (request: OverlayPointRequest) => Promise<PointResponse>;

export type OverlayToolDependencies = {
  apiKey: string;
  drawingStore: DrawingStore;
  capture: OverlayCapture;
  findPoints: OverlayPointLookup;
  logger?: Logger;
};
