import type {
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Sprite,
  WebGLRenderer,
} from "three";

import type { PixelSize } from "@ovr/contracts/overlay/schema";
import type { RoomPanel, RoomPose, RoomVector } from "@ovr/drawing/room/geometry";
import type { SolidNode } from "@ovr/drawing/solid/schema";

import type { RoomSceneDependencies } from "@/room/schema/scene";
import type { RoomStore } from "@/room/schema/state";

export type RoomPlacement = {
  id: string;
  model: Object3D;
  spot: RoomVector;
  widthInUnits: number;
  turn: number;
  label: string;
  isVisible: boolean;
  isBuilding: boolean;
  panel: RoomPanel | null;
};

export type NameTagText = {
  text: string;
  font: string;
};

export type NameTag = {
  sprite: Sprite;
  aspect: number;
};

export type RoomSign = {
  sprite: Sprite;
  aspect: number;
};

export type RoomSolidNode = {
  kind: "solid";
  model: Object3D;
  node: SolidNode;
  tag: Sprite;
  aspect: number;
  extent: number;
  height: number;
};

export type RoomSignNode = {
  kind: "sign";
  model: Object3D;
  sign: Sprite;
  aspect: number;
};

export type RoomPanelNode = {
  kind: "panel";
  model: Object3D;
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  aspect: number;
};

export type RoomNode = RoomSolidNode | RoomSignNode | RoomPanelNode;

export type PainterState = {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  nodes: Map<string, RoomNode>;
};

export type RoomPainter = {
  show: (placements: readonly RoomPlacement[]) => void;
  draw: (pose: RoomPose, canvasSize: PixelSize) => void;
  dispose: () => void;
};

export type RoomViewRequest = RoomSceneDependencies & {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  store: Pick<RoomStore, "getState" | "onFrame">;
};

export type ViewState = {
  painter: RoomPainter | null;
  isLoading: boolean;
  isStopped: boolean;
  drawn: string;
};
