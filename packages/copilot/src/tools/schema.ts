import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { TaskStep } from "@ovr/contracts/guide/task";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { RoomView } from "@ovr/drawing/room/geometry";
import type { Viewport } from "@ovr/drawing/screen/schema";
import type { DrawingStore, ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { ProblemRegion, StepCheck, StepCheckInput } from "@ovr/live/check/schema";
import type { PhotoInput, PhotoReading } from "@ovr/live/photo/schema";
import type { Logger } from "@ovr/observability/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";
import type { HandsStore } from "@ovr/drawing/hands/schema";
import type { PictureLibraryLoader } from "@ovr/drawing/library/schema";
import type { ObjectDependencies } from "@ovr/drawing/object/schema";
import type { answerOverlayToolCall } from "@ovr/drawing/overlay/tool";
import type { SearchClock, SearchStore } from "@ovr/copilot/find/schema";
import type { TaskStore } from "@ovr/copilot/guide/schema";
import type { MemoryStore } from "@ovr/copilot/memory/schema";

export type SketchLookupPorts = {
  fetch: AnswerFetcher;
  logger: Logger;
  loadLibrary: PictureLibraryLoader;
};

export type StepCheckLookup = (input: StepCheckInput) => Promise<StepCheck>;

export type PhotoLookup = (input: PhotoInput) => Promise<PhotoReading>;

export type ToolAnswer = (
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
) => Promise<LiveToolOutput>;

export type RoomSketch = {
  subject: string;
  figure: SketchFigure;
};

export type RoomSketchRequest = Viewport & {
  callId: string;
  view: RoomView;
  at: NormalizedPoint;
  sketches: readonly RoomSketch[];
  dependencies: Pick<ObjectDependencies, "drawingStore" | "solidStore">;
};

export type ToolDependencies = ObjectDependencies & {
  answerObject: ToolAnswer;
  answerRoom: ToolAnswer;
  placeRoomSketches: (request: RoomSketchRequest) => Promise<string[]>;
  handsStore: HandsStore;
  checkStep: StepCheckLookup;
  readPhoto: PhotoLookup;
  readCameraSource: () => MediaProvider | null;
  taskStore: TaskStore;
  searchStore: SearchStore;
  searchClock: SearchClock;
  memoryStore: Pick<MemoryStore, "remember">;
  readHeldKeys: () => readonly string[];
  drawingDeadlineInMilliseconds: number;
};

export type StepDrawingReport = {
  missing: string[];
  isStillDrawing?: boolean;
};

export type CheckAttempt = {
  callId: string;
  machine: TaskMachine;
  step: TaskStep;
  success: string;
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

export type OverlayToolModule = {
  answerOverlayToolCall: typeof answerOverlayToolCall;
};
