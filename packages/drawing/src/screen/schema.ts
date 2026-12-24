import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { SketchPlacement, SketchSize, SketchStroke } from "@ovr/contracts/sketch/schema";

export type Viewport = {
  videoSize: PixelSize;
  displaySize: PixelSize;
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
