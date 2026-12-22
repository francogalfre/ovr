import type { Group, OrthographicCamera, Scene, WebGLRenderer } from "three";
import type { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import type { DrawingStore, ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { Piece, SceneAnswer } from "@ovr/contracts/object/scene";
import type { ObjectArguments, RequestedObject } from "@ovr/contracts/object/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { SketchStroke } from "@ovr/contracts/sketch/schema";

export type SolidSource =
  | { kind: "model"; path: string }
  | { kind: "pieces"; pieces: readonly Piece[] };

export type SolidAnchor = { kind: "figure" } | { kind: "point"; target: string; sideRatio: number };

export type Solid = {
  source: SolidSource;
  anchor: SolidAnchor;
};

export type SolidStore = {
  addSolid: (id: string, solid: Solid) => void;
  findSolid: (id: string) => Solid | null;
  removeSolid: (id: string) => void;
  listSolidIds: () => string[];
};

export type SceneLookupRequest = {
  provider: Provider;
  apiKey: string;
  names: readonly string[];
};

export type SceneLookup = (request: SceneLookupRequest) => Promise<SceneAnswer>;

export type SolidToolPorts = {
  findScene: SceneLookup;
  prepareSolids: () => Promise<void>;
  solidStore: SolidStore;
};

export type PlannedObject = {
  requested: RequestedObject;
  source: SolidSource | null;
};

export type ObjectPlan = {
  objects: PlannedObject[];
  reason: string | null;
};

export type ShownObject = PlannedObject & {
  strokes: readonly SketchStroke[];
};

export type SolidBox = {
  center: PixelPoint;
  sideInPixels: number;
};

export type SolidPlacement = SolidBox & {
  id: string;
  source: SolidSource;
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
  createStage: () => Promise<Stage>;
  reportFailure: (reason: string) => void;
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
  source: SolidSource;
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

export type StageState = {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: OrthographicCamera;
  loader: GLTFLoader;
  nodes: Map<string, SolidNode | null>;
  placements: readonly SolidPlacement[];
  readColor: (name: string) => string;
  reducedMotion: MediaQueryList;
  animationFrameId: number | null;
  reportFailure: (reason: string) => void;
};
