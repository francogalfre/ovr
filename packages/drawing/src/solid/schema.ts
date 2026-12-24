import type {
  BufferGeometry,
  Group,
  Matrix4,
  Object3D,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";

import type { DrawingStore, ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { Piece, SolidMaterial } from "@ovr/contracts/object/scene";
import type { ObjectArguments, RequestedObject } from "@ovr/contracts/object/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { SketchStroke } from "@ovr/contracts/sketch/schema";

import type { ObjectDependencies } from "@ovr/drawing/object/schema";
import type { RoomAnchor, RoomView } from "@ovr/drawing/room/geometry";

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

export type SolidJob = {
  preparing: Promise<ShownObject>;
  slotId: string;
  isWanted: () => boolean;
};

export type SolidStore = {
  findJob: (key: string) => SolidJob | null;
  addJob: (key: string, job: SolidJob) => void;
  removeJob: (key: string, job: SolidJob) => void;
  addSign: (id: string) => void;
  removeSign: (id: string) => void;
  listSignIds: () => string[];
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
  name: string;
  image: string | null;
};

export type SceneLookup = (request: SceneLookupRequest) => Promise<readonly Piece[]>;

export type SolidToolPorts = {
  findScene: SceneLookup;
  checkSolidSupport: () => void;
  buildSolid: (source: SolidSource) => Promise<Object3D>;
  solidStore: SolidStore;
  objectDeadlineInMilliseconds: number;
  solidClock: SolidClock;
  sceneQueue: SceneQueue;
  showNotice: (text: string) => void;
};

export type SolidClock = {
  now: () => number;
  wait: (milliseconds: number) => Promise<void>;
};

export type SceneQueue = <Answer>(work: () => Promise<Answer>) => Promise<Answer>;

export type ShownObject = {
  requested: RequestedObject;
  model: Object3D | null;
  strokes: readonly SketchStroke[];
  failure: string | null;
};

export type ObjectState = "building" | "shown" | "sketched" | "failed" | "replaced";

export type RoomRunState = {
  startView: RoomView | null;
  isOn: boolean;
  retry: boolean[];
  noSurface: boolean;
  announcedNoSurface: boolean;
};

export type ObjectRun = {
  callId: string;
  objectArguments: ObjectArguments;
  dependencies: ObjectDependencies;
  clearCount: number;
  earlierDrawingIds: ReadonlySet<string>;
  states: ObjectState[];
  jobs: SolidJob[];
  failures: string[];
  announcedFailureIndices: Set<number>;
  reference: Promise<ReferencePicture>;
  referenceReason: string | null;
  located: LocatedObjects | null;
  isSupported: boolean;
  isRateLimited: boolean;
  hasAnswered: boolean;
  room: RoomRunState;
};

export type ReferencePicture = {
  image: string | null;
  reason: string | null;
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
  view: RoomView | null;
};

export type SlotEntry = {
  id: string;
  index: number;
  requested: RequestedObject;
};

export type ScreenSlot = {
  kind: "screen";
  id: string;
  index: number;
  figure: SketchFigure;
};

export type TargetSlot = {
  kind: "target";
  id: string;
  index: number;
  target: string;
  point: NormalizedPoint;
};

export type RoomSlot = {
  kind: "room";
  id: string;
  index: number;
  anchor: RoomAnchor;
  target: string | undefined;
  point: NormalizedPoint | null;
};

export type Slot = ScreenSlot | TargetSlot | RoomSlot;

export type SignRequest = {
  id: string;
  target: string;
  figure: SketchFigure;
  isScreenWide: boolean;
};

export type FillRequest = {
  slot: Slot | undefined;
  job: SolidJob;
  entryId: string;
  shown: ShownObject;
  run: ObjectRun;
};

export type NoticeMessages = {
  unshown: string;
  retry: string;
  rateLimit: string;
  noSurface: string;
};

export type VertexAttribute = ReturnType<BufferGeometry["getAttribute"]>;

export type MeshPart = {
  piece: Piece;
  matrices: Matrix4[];
  geometries: BufferGeometry[];
  areaInSquareUnits: number;
};

export type SolidNode = {
  anchor: Group;
  spin: Group;
  appearedAtInMilliseconds: number;
};

export type SunSetting = {
  intensity: number;
  direction: readonly [number, number, number];
};

export type Detail = {
  aroundSegments: number;
  sphereRings: number;
  torusRingSegments: number;
  crossSectionSegments: number;
  cornerSegments: number;
};

export type TubeRequest = {
  points: readonly (readonly [number, number, number])[];
  thickness: number;
  isSmooth: boolean;
  radialSegments: number;
};

export type Budget = {
  triangles: number;
  copies: number;
};

export type MeshBucket = {
  material: SolidMaterial;
  color: string;
  parts: BufferGeometry[];
};

export type StageEnvironment = {
  document: Document;
  pixelRatio: number;
  reducedMotion: MediaQueryList;
  onContextLost: () => void;
  readTimeInMilliseconds: () => number;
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

export type SyncState = {
  request: SolidSyncRequest;
  stage: Promise<Stage> | null;
  restartTimes: number[];
};
