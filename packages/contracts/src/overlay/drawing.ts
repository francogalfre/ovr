import type { Diagram } from "@ovr/contracts/diagram/schema";
import type { Figure, FigureColor } from "@ovr/contracts/overlay/figures";
import type { DrawingStyle, NormalizedBox, NormalizedPoint } from "@ovr/contracts/overlay/schema";

type DrawingBase = {
  id: string;
  style: DrawingStyle;
  target: string;
  color?: FigureColor;
};

export type RingDrawing = DrawingBase & {
  kind: "ring";
  center: NormalizedPoint;
};

export type ArrowDrawing = DrawingBase & {
  kind: "arrow";
  to: NormalizedPoint;
  tipBox?: NormalizedBox;
  from?: NormalizedPoint;
  toTarget?: string;
};

export type BoxDrawing = DrawingBase & {
  kind: "box";
  box: NormalizedBox;
  turn?: number;
  text?: string;
  canBecomeOutline?: boolean;
  isAnchorOnly?: boolean;
};

export type OutlineMorph = {
  points: readonly NormalizedPoint[];
  startedAtInMilliseconds: number;
};

export type TurnSwing = {
  turn: number;
  startedAtInMilliseconds: number;
};

export type OutlineDrawing = DrawingBase & {
  kind: "outline";
  points: readonly NormalizedPoint[];
  text?: string;
};

export type LabelDrawing = DrawingBase & {
  kind: "label";
  point: NormalizedPoint;
  text: string;
  scale?: number;
};

export type FigureDrawing = DrawingBase & {
  kind: "figure";
  figures: readonly Figure[];
  isScreenPicture?: boolean;
};

export type DiagramDrawing = DrawingBase & {
  kind: "diagram";
  diagram: Diagram;
};

export type Drawing =
  | RingDrawing
  | ArrowDrawing
  | BoxDrawing
  | OutlineDrawing
  | LabelDrawing
  | FigureDrawing
  | DiagramDrawing;

export type ReferenceFrame = {
  width: number;
  height: number;
  pixels: Uint8Array<ArrayBuffer>;
};

export type DrawingEntry = {
  drawing: Drawing;
  createdAtInMilliseconds: number;
  expiresAtInMilliseconds: number | null;
  isVisible: boolean;
  visibilityChangedAtInMilliseconds?: number;
  matchedShare?: number;
  morph?: OutlineMorph;
  swing?: TurnSwing;
};

export type DrawingStore = {
  addDrawing: (drawing: Drawing, reference?: ReferenceFrame | null) => void;
  takeReference: (id: string) => ReferenceFrame | null;
  updateDrawing: (drawing: Drawing, matchedShare?: number) => void;
  recolorDrawing: (id: string, color: FigureColor) => void;
  hideDrawing: (id: string) => void;
  keepDrawing: (id: string) => void;
  renewDrawing: (id: string) => void;
  removeDrawing: (id: string) => void;
  clearDrawings: () => void;
  removeExpiredDrawings: (nowInMilliseconds: number) => void;
  getDrawings: () => readonly DrawingEntry[];
  subscribe: (listener: () => void) => () => void;
};
