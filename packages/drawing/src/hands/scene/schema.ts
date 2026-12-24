import type { BufferGeometry, Group, Scene } from "three";
import type { PerspectiveCamera, Vector3, WebGLRenderer } from "three";

import type { HandSide } from "@ovr/contracts/hands/schema";
import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import type { Ghost, Skin } from "@ovr/drawing/hands/ghost/schema";
import type { Arm, HandAsset, HandRig } from "@ovr/drawing/hands/model/schema";
import type { Motion } from "@ovr/drawing/hands/motion/schema";
import type { Cue, HandsEntry } from "@ovr/drawing/hands/schema";
import type { DrawingPalette } from "@ovr/drawing/overlay/schema";

export type HandPlacement = HandsEntry & {
  id: string;
  center: PixelPoint;
  widthInPixels: number;
  heightInPixels: number;
  turnInRadians: number;
  opacity: number;
};

export type Actor = {
  entry: HandsEntry;
  anchor: Group;
  shade: Group;
  mover: Group;
  rig: HandRig;
  arm: Arm;
  skins: readonly Skin[];
  motion: Motion;
  cue: Cue | null;
  pixelsPerMeter: number;
  widthInPixels: number;
};

export type ActorRequest = {
  placement: HandPlacement;
  picture: PixelSize;
  pixelsPerMeter: number | undefined;
  atLeastSeconds: number;
  asset: HandAsset;
  ghost: Ghost;
};

export type HandAssets = Record<HandSide, HandAsset>;

export type HandsStageEnvironment = {
  document: Document;
  pixelRatio: number;
  reducedMotion: MediaQueryList;
  onContextLost: () => void;
  readTimeInMilliseconds: () => number;
};

export type HandsStage = {
  show: (placements: readonly HandPlacement[], canvasSize: PixelSize) => void;
  dispose: () => void;
};

export type CueRequest = {
  surface: CanvasRenderingContext2D;
  palette: DrawingPalette;
  camera: PerspectiveCamera;
  size: PixelSize;
  actor: Actor;
  opacity: number;
  tap: number | null;
};

export type Surfaces = {
  renderer: WebGLRenderer;
  camera: PerspectiveCamera;
  flat: CanvasRenderingContext2D;
  ratio: number;
  resize: (size: PixelSize) => void;
  dispose: () => void;
};

export type Blocker = { geometry: BufferGeometry; depth: number; normal?: Vector3 };

export type Cast = {
  actors: Map<string, Actor>;
  startedAt: Map<string, number>;
  hands: Scene;
  occluders: Scene;
  ghost: Ghost;
  assets: HandAssets;
};

export type Casting = {
  cast: Cast;
  placements: readonly HandPlacement[];
  picture: PixelSize;
  nowInMilliseconds: number;
};

export type Beat = { localSeconds: number; isShown: boolean };

export type FrameRequest = {
  cast: Cast;
  surfaces: Surfaces;
  palette: DrawingPalette;
  placements: readonly HandPlacement[];
  size: PixelSize;
  nowInMilliseconds: number;
  isStill: boolean;
};

export type Posed = {
  actor: Actor;
  opacity: number;
  lift: number;
  scale: number;
  tap: number | null;
};

export type StageState = {
  environment: HandsStageEnvironment;
  surfaces: Surfaces;
  cast: Cast;
  palette: DrawingPalette;
  placements: readonly HandPlacement[];
  size: PixelSize;
  frameId: number | null;
  paintedAtInMilliseconds: number;
};

export type HandsStageRequest = {
  container: HTMLElement;
  environment: HandsStageEnvironment;
  assets: HandAssets;
};
