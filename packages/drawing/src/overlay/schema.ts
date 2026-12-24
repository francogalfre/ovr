import type { Logger } from "@ovr/observability/schema";

import type { ReserveExtraRequest } from "@ovr/contracts/answer/schema";

import type { FigureColor } from "@ovr/contracts/overlay/figures";
import type {
  ArrowDrawing,
  Drawing,
  DrawingStore,
  ReferenceFrame,
} from "@ovr/contracts/overlay/drawing";
import type { OverlayOutput, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { PointFound, PointResponse } from "@ovr/contracts/point/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

export type OverlayDrawingBatch = {
  drawings: readonly Drawing[];
  missing: string[];
};

export type MissingReport = Pick<OverlayOutput, "reason" | "error">;

export type PixelBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ProjectionRequest = {
  videoSize: PixelSize;
  canvasSize: PixelSize;
  isMirrored: boolean;
};

export type DrawingPalette = Record<FigureColor, string> & {
  outline: string;
  backdrop: string;
};

export type CreatePath = (data: string) => Path2D;

export type DrawingSurface = {
  strokeStyle: string | CanvasGradient | CanvasPattern;
  fillStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  lineDashOffset: number;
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
  rect: (x: number, y: number, width: number, height: number) => void;
  clip: () => void;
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
  stroke: (path?: Path2D) => void;
  fill: { (): void; (path: Path2D): void };
  setLineDash: (segments: number[]) => void;
  roundRect: (
    x: number,
    y: number,
    width: number,
    height: number,
    radii?: number | DOMPointInit | (number | DOMPointInit)[],
  ) => void;
  fillText: (text: string, x: number, y: number) => void;
  strokeText: (text: string, x: number, y: number) => void;
  measureText: (text: string) => { width: number };
  translate: (x: number, y: number) => void;
  scale: (x: number, y: number) => void;
};

export type CurveRequest = {
  surface: DrawingSurface;
  points: readonly PixelPoint[];
  isClosed: boolean;
};

export type ArrowAim = {
  x: number;
  y: number;
  length: number;
};

export type ArrowSegment = {
  from: PixelPoint;
  tip: PixelPoint;
};

export type AimRequest = {
  box: PixelBox;
  canvasSize: PixelSize;
  avoided: PixelBox | null;
  previous: ArrowAim | undefined;
};

export type AimCandidate = {
  aim: ArrowAim;
  isClear: boolean;
  score: number;
};

export type QuadraticCurve = {
  from: PixelPoint;
  control: PixelPoint;
  to: PixelPoint;
};

export type ArrowCourse = {
  curve: QuadraticCurve;
  share: number;
};

export type Pointing = {
  aimsById: Map<string, ArrowAim>;
  findLabel: (arrow: ArrowDrawing, context: DrawingRenderContext) => PixelBox | null;
};

export type ArrowHead = {
  tip: PixelPoint;
  base: PixelPoint;
};

export type HeadRequest = {
  surface: DrawingSurface;
  palette: DrawingPalette;
  color: string;
  head: ArrowHead;
  progress: number;
};

export type HeadedPolyline = {
  points: readonly PixelPoint[];
  head: ArrowHead | null;
};

export type PixelPolylineRequest = {
  surface: DrawingSurface;
  context: DrawingRenderContext;
  points: readonly PixelPoint[];
  isClosed: boolean;
  isSmooth: boolean;
  color: string;
  strokeWidthInPixels: number;
};

export type CornerPin = {
  x: number;
  y: number;
  horizontalDirection: number;
  verticalDirection: number;
};

export type PinnedCorner = {
  corner: CornerPin;
  placed: (point: PixelPoint) => PixelPoint;
};

export type CornerStyle = {
  armLength: number;
  radius: number;
};

export type DrawingRenderContext = {
  pointing?: Pointing;
  surface: DrawingSurface;
  projection: ProjectionRequest;
  palette: DrawingPalette;
  progress: number;
  createPath: CreatePath;
};

export type DrawingAppearance = {
  opacity: number;
  scale: number;
  progress: number;
};

export type DrawingRenderRequest = {
  pointing?: Pointing;
  surface: DrawingSurface;
  projection: ProjectionRequest;
  palette: DrawingPalette;
  createPath: CreatePath;
  nowInMilliseconds: number;
  prefersReducedMotion: boolean;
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
  outlineLabels?: string[];
  parentSpanId?: string;
  reserveExtraRequest?: ReserveExtraRequest;
};

export type OverlayPointLookup = (request: OverlayPointRequest) => Promise<PointResponse>;

export type OverlayLookupRequest = {
  targets: readonly string[];
  outlineTargets: ReadonlySet<string>;
};

export type LocatedTargets = {
  points: Map<string, PointFound>;
  reference: ReferenceFrame | null;
};

export type MarkRecord = {
  sequence: number;
  target: string;
};

export type MarkClaims = {
  begin: () => number;
  record: (sequence: number, targets: readonly string[]) => void;
  isOutdated: (sequence: number, target: string) => boolean;
};

export type OverlayToolDependencies = {
  provider: Provider;
  apiKey: string;
  drawingStore: DrawingStore;
  capture: OverlayCapture;
  captureReference?: () => ReferenceFrame | null;
  findPoints: OverlayPointLookup;
  logger?: Logger;
  answerWithinInMilliseconds?: number;
  wait?: (milliseconds: number) => Promise<void>;
  claims?: MarkClaims;
  language?: string;
  showNotice?: (text: string) => void;
  solidStore?: { readClearCount: () => number };
  isCurrentSession?: () => boolean;
  isSameCamera?: () => boolean;
};

export type SketchBox = {
  center: PixelPoint;
  sideInPixels: number;
};

export type OverlayNotices = {
  unmarked: string;
};
