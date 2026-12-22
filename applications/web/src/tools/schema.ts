import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type {
  SketchAnswer,
  SketchPlacement,
  SketchSize,
  SketchStroke,
} from "@ovr/contracts/sketch/schema";

import type { OverlayToolDependencies } from "@/overlay/schema";

export type SketchLookupRequest = {
  provider: Provider;
  apiKey: string;
  subjects: readonly string[];
};

export type SketchLookup = (request: SketchLookupRequest) => Promise<SketchAnswer>;

export type Viewport = {
  videoSize: PixelSize;
  displaySize: PixelSize;
};

export type ToolDependencies = OverlayToolDependencies & {
  findSketch: SketchLookup;
  readViewport: () => Viewport;
  isMirrored: boolean;
};

export type SketchPicture = {
  subject: string;
  label?: string | undefined;
  strokes: readonly SketchStroke[];
};

export type SketchPlacementRequest = Viewport & {
  pictures: readonly SketchPicture[];
  placement: SketchPlacement;
  at: NormalizedPoint | null;
  size: SketchSize;
  isMirrored: boolean;
};

export type Grid = {
  columns: number;
  rows: number;
  cellSideInPixels: number;
};

export type GridRequest = {
  count: number;
  grid: Grid;
  labelBandInPixels: number;
};

export type SketchLayout = {
  sideInPixels: number;
  centers: PixelPoint[];
};

export type SketchFailureReason = {
  reason: string;
  advice: string;
};
