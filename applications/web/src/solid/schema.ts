import type { ToolDependencies } from "@/tools/schema";
import type { Group, Object3D, OrthographicCamera, Scene, WebGLRenderer } from "three";

import type { DrawingStore, ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { Piece, SceneAnswer } from "@ovr/contracts/object/scene";
import type { ObjectArguments, RequestedObject } from "@ovr/contracts/object/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { SketchStroke } from "@ovr/contracts/sketch/schema";

import type { RoomAnchor } from "@/room/schema/geometry";

export type SolidSource =
  | { kind: "model"; path: string }
  | { kind: "pieces"; pieces: readonly Piece[] };

export type SolidAnchor =
  | { kind: "figure" }
  | { kind: "point"; target: string; sideRatio: number }
  | RoomAnchor;

export type Solid = {
  model: Object3D;
  anchor: SolidAnchor;
};

export type SolidStore = {
  addSolid: (id: string, solid: Solid) => void;
  findSolid: (id: string) => Solid | null;
  removeSolid: (id: string) => void;
  listSolidIds: () => string[];
  markCleared: () => void;
  readClearCount: () => number;
};

export type SceneLookupRequest = {
  provider: Provider;
  apiKey: string;
  names: readonly string[];
};

export type SceneLookup = (request: SceneLookupRequest) => Promise<SceneAnswer>;

export type SolidToolPorts = {
  findScene: SceneLookup;
  checkSolidSupport: () => void;
  buildSolid: (source: SolidSource) => Promise<Object3D>;
  solidStore: SolidStore;
  objectDeadlineInMilliseconds: number;
};

export type PlannedObject = {
  requested: RequestedObject;
  model: Object3D | null;
};

export type ObjectPlan = {
  objects: PlannedObject[];
  reason: string | null;
};

export type ShownObject = PlannedObject & {
  strokes: readonly SketchStroke[];
};

export type Deadline = {
  limit: <Answer>(work: Promise<Answer>, reserveInMilliseconds: number) => Promise<Answer>;
  sketchReserveInMilliseconds: number;
};

export type SolidBox = {
  center: PixelPoint;
  sideInPixels: number;
};

export type SolidPlacement = SolidBox & {
  id: string;
  model: Object3D;
  isVisible: boolean;
};

export type Stage = {
  show: (placements: readonly SolidPlacement[], canvasSize: PixelSize) => void;
  dispose: () => void;
};

export type SolidSyncRequest = {
  drawingStore: DrawingStore;
  solidStore: SolidStore;
  readCanvasSize: () => PixelSize;
  readVideoSize: () => PixelSize;
  isMirrored: boolean;
  createStage: (onContextLost: () => void) => Promise<Stage>;
  reportFailure: (reason: string) => void;
  readTimeInMilliseconds: () => number;
};

export type SolidSync = {
  refresh: () => void;
  stop: () => void;
};

export type LocatedObjects = {
  points: ReadonlyMap<string, NormalizedPoint>;
  reference: ReferenceFrame | null;
};

export type ShowRequest = {
  callId: string;
  objectArguments: ObjectArguments;
  objects: readonly ShownObject[];
  located: LocatedObjects;
};

export type AnchoredObject = {
  id: string;
  target: string;
  point: NormalizedPoint;
  model: Object3D;
  text: string;
};

export type ReportRequest = {
  objects: readonly ShownObject[];
  located: LocatedObjects;
  reason: string | null;
  skippedNames: readonly string[];
};

export type SolidNode = {
  anchor: Group;
  spin: Group;
};

export type StageEnvironment = {
  document: Document;
  pixelRatio: number;
  reducedMotion: MediaQueryList;
  onContextLost: () => void;
};

export type StageState = {
  environment: StageEnvironment;
  renderer: WebGLRenderer;
  scene: Scene;
  camera: OrthographicCamera;
  nodes: Map<string, SolidNode>;
  placements: readonly SolidPlacement[];
  animationFrameId: number | null;
  drawnAtInMilliseconds: number;
  isDirty: boolean;
  signature: string;
  canvasSize: PixelSize;
};

export type BuildPorts = {
  dependencies: ToolDependencies;
  deadline: Deadline;
  failures: string[];
};

export type PreparedObjects = {
  objects: ShownObject[];
  reason: string | null;
};

export type SyncState = {
  request: SolidSyncRequest;
  stage: Promise<Stage> | null;
  restartTimes: number[];
};
