import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from "three";

import { buildRoomNode, disposeRoomNode, positionRoomNode } from "@/room/node";
import type { RoomPose } from "@/room/schema/geometry";
import type { PainterState, RoomPainter, RoomPlacement } from "@/room/schema/paint";
import type { PixelSize } from "@ovr/contracts/overlay/schema";

const TAG_HEIGHT_IN_CANVAS_PIXELS = 56;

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

    if (roomNode === undefined) {
      roomNode = buildRoomNode(placement);
      state.nodes.set(placement.id, roomNode);
      state.scene.add(roomNode.node.anchor, roomNode.tag);
    }

    positionRoomNode(roomNode, placement);
  }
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

  for (const { tag } of state.nodes.values()) {
    const aspect: number = tag.userData["aspect"];

    tag.scale.set(tagHeight * aspect, tagHeight, 1);
  }
}

function dispose(state: PainterState): void {
  removeStaleNodes(state, new Set());
  state.renderer.dispose();
  state.renderer.forceContextLoss();
  state.renderer.domElement.remove();
}
