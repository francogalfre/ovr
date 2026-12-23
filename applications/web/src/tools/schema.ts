import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Logger } from "@ovr/observability/schema";
import type { ProblemRegion, StepCheck, StepCheckInput } from "@ovr/live/check/schema";
import type { PhotoInput, PhotoReading } from "@ovr/live/photo/schema";
import type { TaskStep } from "@ovr/contracts/guide/task";
import type { DrawingStore, ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { TaskMachine } from "@ovr/shared/guide/schema";
import type {
  RequestedDrawing,
  SketchAnswer,
  SketchPlacement,
  SketchSize,
  SketchStroke,
} from "@ovr/contracts/sketch/schema";

import type { SearchClock, SearchStore } from "@/find/schema";
import type { TaskStore } from "@/guide/schema";
import type { PictureLibraryLoader } from "@/library/schema";
import type { RoomTools } from "@/room/schema/state";
import type { MemoryStore } from "@/memory/schema";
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

export type StepCheckLookup = (input: StepCheckInput) => Promise<StepCheck>;

export type PhotoLookup = (input: PhotoInput) => Promise<PhotoReading>;

export type ToolDependencies = OverlayToolDependencies &
  SolidToolPorts & {
    findSketch: SketchLookup;
    checkStep: StepCheckLookup;
    readPhoto: PhotoLookup;
    language: string;
    isCurrentSession: () => boolean;
    isSameCamera: () => boolean;
    isCameraLive: () => boolean;
    readCameraSource: () => MediaProvider | null;
    readViewport: () => Viewport;
    isMirrored: boolean;
    taskStore: TaskStore;
    searchStore: SearchStore;
    searchClock: SearchClock;
    isPageHidden: () => boolean;
    memoryStore: Pick<MemoryStore, "remember">;
    room: RoomTools;
    readHeldKeys: () => readonly string[];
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

export type CheckAttempt = {
  callId: string;
  machine: TaskMachine;
  step: TaskStep;
  success: string;
};

export type CheckFrame = {
  image: string;
  reference: ReferenceFrame;
};

export type UnusableFrame = {
  reason: string;
};

export type ProblemView = Pick<ToolDependencies, "readViewport" | "isMirrored">;

export type ProblemMarkRequest = {
  drawingStore: DrawingStore;
  callId: string;
  region: ProblemRegion;
  label: string;
  reference: ReferenceFrame;
};

export type RememberDependencies = {
  memoryStore: Pick<MemoryStore, "remember">;
  readHeldKeys: () => readonly string[];
};
