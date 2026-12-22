import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Logger } from "@ovr/observability/schema";
import type {
  RequestedDrawing,
  SketchAnswer,
  SketchPlacement,
  SketchSize,
  SketchStroke,
} from "@ovr/contracts/sketch/schema";

import type { TaskStore } from "@/guide/schema";
import type { PictureLibraryLoader } from "@/library/schema";
import type { OverlayToolDependencies } from "@/overlay/schema";
import type { SolidToolPorts } from "@/solid/schema";

export type SketchLookupRequest = {
  provider: Provider;
  apiKey: string;
  drawings: readonly RequestedDrawing[];
};

export type SketchLookupPorts = {
  fetch: AnswerFetcher;
  logger: Logger;
  loadLibrary: PictureLibraryLoader;
};

export type SketchLookup = (request: SketchLookupRequest) => Promise<SketchAnswer>;

export type Viewport = {
  videoSize: PixelSize;
  displaySize: PixelSize;
};

export type ToolDependencies = OverlayToolDependencies &
  SolidToolPorts & {
    findSketch: SketchLookup;
    readViewport: () => Viewport;
    isMirrored: boolean;
    taskStore: TaskStore;
    drawingDeadlineInMilliseconds: number;
  };

export type StepDrawingReport = {
  missing: string[];
  isStillDrawing?: boolean;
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
