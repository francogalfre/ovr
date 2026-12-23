import type { RefObject } from "react";
import type { Object3D, PerspectiveCamera, Scene, Sprite, WebGLRenderer } from "three";

import type { ObjectArguments } from "@ovr/contracts/object/schema";
import type { NormalizedPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import type { CameraStatus } from "@/camera/schema";
import type { LocatedObjects, ShownObject, SolidNode, SolidStore } from "@/solid/schema";
import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

export type RoomVector = readonly [number, number, number];

export type RoomRotation = readonly [number, number, number, number];

export type RoomPose = {
  position: RoomVector;
  rotation: RoomRotation;
  projection: readonly number[];
};

export type RoomView = RoomPose & {
  points: readonly RoomVector[];
  canvasSize: PixelSize;
};

export type RoomRay = {
  origin: RoomVector;
  direction: RoomVector;
};

export type CanvasPoint = {
  horizontal: number;
  vertical: number;
};

export type RoomAnchor = {
  kind: "room";
  name: string;
  label: string;
  spot: RoomVector;
  widthInUnits: number;
  turn: number;
};

export type PoseReading = {
  pose: RoomPose;
  isTracking: boolean;
};

export type MotionSource = {
  prototype: object;
  requestPermission?: () => Promise<string>;
};

export type RoomFailure = "denied" | "failed" | "interrupted";

export type RoomStatus = "off" | "loading" | "searching" | "ready" | "lost";

export type RoomState = {
  isOn: boolean;
  status: RoomStatus;
  failure: RoomFailure | null;
};

export type RoomListeners = {
  onStream: (stream: MediaStream) => void;
  onPose: (pose: RoomPose) => void;
  onTracking: (isTracking: boolean) => void;
  onFailure: () => void;
};

export type RoomStartRequest = {
  canvas: HTMLCanvasElement;
  listeners: RoomListeners;
};

export type RoomAdapter = {
  start: (request: RoomStartRequest) => Promise<void>;
  stop: () => void;
  readPoints: () => readonly RoomVector[];
};

export type RoomStore = {
  subscribe: (listener: () => void) => () => void;
  getState: () => RoomState;
  turnOn: () => void;
  turnOff: (failure?: RoomFailure) => void;
  reportStatus: (status: RoomStatus) => void;
  recordPose: (pose: RoomPose, canvasSize: PixelSize) => void;
  readView: () => RoomView | null;
  connectPoints: (readPoints: () => readonly RoomVector[]) => void;
  onFrame: (listener: RoomFrameListener) => () => void;
  scaleFor: (distanceInUnits: number) => number;
};

export type RoomFrameListener = (pose: RoomPose, canvasSize: PixelSize) => void;

export type RoomTools = Pick<RoomStore, "getState" | "readView" | "scaleFor">;

export type RoomPlacement = {
  id: string;
  model: Object3D;
  spot: RoomVector;
  widthInUnits: number;
  turn: number;
  label: string;
  isVisible: boolean;
};

export type NameTagText = {
  text: string;
  font: string;
};

export type RoomNode = {
  node: SolidNode;
  tag: Sprite;
  extent: number;
  height: number;
};

export type PainterState = {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  nodes: Map<string, RoomNode>;
};

export type RoomPainter = {
  show: (placements: readonly RoomPlacement[]) => void;
  draw: (view: RoomPose, canvasSize: PixelSize) => void;
  dispose: () => void;
};

export type RoomSpot = {
  spot: RoomVector;
  distanceInUnits: number;
};

export type SpotRequest = {
  view: RoomView;
  point: CanvasPoint;
};

export type ImagePointRequest = {
  point: NormalizedPoint;
  videoSize: PixelSize;
  canvasSize: PixelSize;
};

export type RoomSceneDependencies = {
  drawingStore: DrawingStore;
  solidStore: SolidStore;
};

export type RoomCameraRequest = {
  adapter: RoomAdapter;
  store: RoomStore;
  canvas: HTMLCanvasElement;
  readTime: () => number;
  showStream: (stream: MediaStream) => void;
  reportStatus: (status: CameraStatus) => void;
};

export type RoomConnectionProps = {
  isOpen: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  onStatusChange: (status: CameraStatus) => void;
};

export type RoomControls = {
  isSupported: boolean;
  isOn: boolean;
  status: RoomStatus;
  failure: RoomFailure | null;
  toggle: () => void;
};

export type RoomModeRequest = {
  releaseCamera: () => void;
};

export type RoomViewRequest = RoomSceneDependencies & {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  store: Pick<RoomStore, "onFrame">;
};

export type ViewState = {
  painter: RoomPainter | null;
  isLoading: boolean;
  isStopped: boolean;
};

export type RoomObjectsRequest = {
  callId: string;
  objectArguments: ObjectArguments;
  rawArguments: unknown;
  objects: readonly ShownObject[];
  located: LocatedObjects;
  startView: RoomView | null;
};

export type RoomObjects = {
  remaining: readonly ShownObject[];
  inRoom: string[];
  isWithoutSurface: boolean;
};

export type DestinationRequest = {
  view: RoomView;
  videoSize: PixelSize;
  point: NormalizedPoint | null | undefined;
};

export type RoomPlacementPlan = {
  request: RoomObjectsRequest;
  buildable: readonly ShownObject[];
};

export type RoomObject = {
  id: string;
  anchor: RoomAnchor;
  model: Object3D;
};

export type SpreadRequest = {
  view: RoomView;
  widths: readonly number[];
};
