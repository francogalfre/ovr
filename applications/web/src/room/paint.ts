import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from "three";

import type { RoomPose } from "@ovr/drawing/room/geometry";
import type { PixelSize } from "@ovr/contracts/overlay/schema";

import { buildRoomNode, disposeRoomNode, positionRoomNode } from "@/room/node";
import type { PainterState, RoomNode, RoomPainter, RoomPlacement } from "@/room/schema/paint";

const TAG_HEIGHT_IN_CANVAS_PIXELS = 56;

const SIGN_HEIGHT_IN_CANVAS_PIXELS = 28;

const SKY_LIGHT = { intensity: 2, groundBrightness: 0.4 } as const;

const SUN_LIGHT = { intensity: 1.6, direction: [0.5, 1, 0.8] } as const;

export function createRoomPainter(container: HTMLElement): RoomPainter {
  const state = createState();

  state.renderer.domElement.className = "size-full object-cover";
  container.append(state.renderer.domElement);

  return {
    show: (placements) => show(state, placements),
    draw: (pose, canvasSize) => draw(state, pose, canvasSize),
    dispose: () => dispose(state),
  };
}

function createState(): PainterState {
  const scene = new Scene();
  const sun = new DirectionalLight();
  const sky = new HemisphereLight();
  const camera = new PerspectiveCamera();

  sky.groundColor.setScalar(SKY_LIGHT.groundBrightness);
  sky.intensity = SKY_LIGHT.intensity;
  sun.intensity = SUN_LIGHT.intensity;
  sun.position.set(...SUN_LIGHT.direction);
  scene.add(sky, sun);

  return {
    renderer: new WebGLRenderer({ alpha: true, antialias: true }),
    scene,
    camera,
    nodes: new Map(),
  };
}

function show(state: PainterState, placements: readonly RoomPlacement[]): void {
  removeStaleNodes(state, new Set(placements.map((placement) => placement.id)));

  for (const placement of placements) {
    let roomNode = state.nodes.get(placement.id);
    const isSign = placement.isBuilding;

    if (
      roomNode !== undefined &&
      (roomNode.model !== placement.model || (roomNode.kind === "sign") !== isSign)
    ) {
      disposeRoomNode(roomNode);
      roomNode = undefined;
    }

    if (roomNode === undefined) {
      roomNode = buildRoomNode(placement);
      state.nodes.set(placement.id, roomNode);
      addRoomNode(state, roomNode);
    }

    positionRoomNode(roomNode, placement);
  }
}

function addRoomNode(state: PainterState, roomNode: RoomNode): void {
  if (roomNode.kind === "sign") {
    state.scene.add(roomNode.sign);
    return;
  }

  if (roomNode.kind === "panel") {
    state.scene.add(roomNode.mesh);
    return;
  }

  state.scene.add(roomNode.node.anchor, roomNode.tag);
}

function removeStaleNodes(state: PainterState, currentIds: ReadonlySet<string>): void {
  for (const [id, roomNode] of state.nodes) {
    if (!currentIds.has(id)) {
      state.nodes.delete(id);
      disposeRoomNode(roomNode);
    }
  }
}

function draw(state: PainterState, pose: RoomPose, canvasSize: PixelSize): void {
  resize(state.renderer, canvasSize);
  aim(state.camera, pose);
  scaleTags(state, pose, canvasSize);
  state.renderer.render(state.scene, state.camera);
}

function resize(renderer: WebGLRenderer, { width, height }: PixelSize): void {
  const canvas = renderer.domElement;

  if (canvas.width !== width || canvas.height !== height) {
    renderer.setSize(width, height, false);
  }
}

function aim(camera: PerspectiveCamera, pose: RoomPose): void {
  camera.position.set(...pose.position);
  camera.quaternion.set(...pose.rotation);
  camera.projectionMatrix.fromArray(pose.projection);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

function scaleTags(state: PainterState, pose: RoomPose, { height }: PixelSize): void {
  const verticalScale = pose.projection[5] ?? 1;
  const tagHeight = (2 * TAG_HEIGHT_IN_CANVAS_PIXELS) / (height * verticalScale);
  const signHeight = (2 * SIGN_HEIGHT_IN_CANVAS_PIXELS) / (height * verticalScale);

  for (const roomNode of state.nodes.values()) {
    if (roomNode.kind === "sign") {
      roomNode.sign.scale.set(signHeight * roomNode.aspect, signHeight, 1);
      continue;
    }

    if (roomNode.kind === "solid") {
      roomNode.tag.scale.set(tagHeight * roomNode.aspect, tagHeight, 1);
    }
  }
}

function dispose(state: PainterState): void {
  removeStaleNodes(state, new Set());
  state.renderer.dispose();
  state.renderer.forceContextLoss();
  state.renderer.domElement.remove();
}
