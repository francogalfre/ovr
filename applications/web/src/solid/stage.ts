import { DirectionalLight, HemisphereLight, OrthographicCamera, Scene, WebGLRenderer } from "three";
import type { Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import type { PixelSize } from "@ovr/contracts/overlay/schema";

import { buildPieceGroup } from "@/solid/mesh";
import { buildSolidNode, disposeSolidNode } from "@/solid/node";
import type { SolidPlacement, SolidSource, Stage, StageState } from "@/solid/schema";

const TURN_IN_RADIANS_PER_MILLISECOND = 0.0006;

const RESTING_TURN_IN_RADIANS = 0.6;

const CAMERA_DISTANCE_IN_PIXELS = 5000;

const MAXIMUM_PIXEL_RATIO = 2;

export function checkStageSupport(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("webgl2");

  if (context === null) {
    throw new Error("WebGL is not available");
  }

  context.getExtension("WEBGL_lose_context")?.loseContext();
}

export function createStage(
  container: HTMLElement,
  reportFailure: (reason: string) => void,
): Stage {
  const state = createState(container, reportFailure);
  const redraw = (): void => render(state);

  document.addEventListener("visibilitychange", redraw);
  state.reducedMotion.addEventListener("change", redraw);
  container.append(state.renderer.domElement);

  return {
    show: (placements, canvasSize) => show(state, placements, canvasSize),
    dispose: () => {
      document.removeEventListener("visibilitychange", redraw);
      state.reducedMotion.removeEventListener("change", redraw);
      dispose(state);
    },
  };
}

function createState(container: HTMLElement, reportFailure: (reason: string) => void): StageState {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  const scene = new Scene();
  const sun = new DirectionalLight();
  const sky = new HemisphereLight();

  sky.groundColor.setScalar(0.4);
  sky.intensity = 2;
  sun.intensity = 1.6;
  sun.position.set(0.5, 1, 0.8);
  scene.add(sky, sun);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAXIMUM_PIXEL_RATIO));
  renderer.domElement.className = "size-full";

  return {
    renderer,
    scene,
    camera: new OrthographicCamera(),
    loader: new GLTFLoader(),
    nodes: new Map(),
    placements: [],
    readColor: (name) => getComputedStyle(container).getPropertyValue(`--color-ink-${name}`).trim(),
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)"),
    animationFrameId: null,
    reportFailure,
  };
}

function show(state: StageState, placements: readonly SolidPlacement[], size: PixelSize): void {
  state.placements = placements;
  state.renderer.setSize(size.width, size.height, false);
  Object.assign(state.camera, {
    left: 0,
    right: size.width,
    top: size.height,
    bottom: 0,
    near: 0,
    far: 2 * CAMERA_DISTANCE_IN_PIXELS,
  });
  state.camera.position.z = CAMERA_DISTANCE_IN_PIXELS;
  state.camera.updateProjectionMatrix();
  removeStaleNodes(state);

  for (const placement of placements) {
    if (!state.nodes.has(placement.id)) {
      state.nodes.set(placement.id, null);
      addNode(state, placement.id, placement.source).catch((error: Error) => {
        state.reportFailure(error.message);
      });
    }
  }

  render(state);
}

function removeStaleNodes(state: StageState): void {
  const currentIds = new Set(state.placements.map((placement) => placement.id));

  for (const [id, node] of state.nodes) {
    if (currentIds.has(id)) {
      continue;
    }

    state.nodes.delete(id);

    if (node !== null) {
      disposeSolidNode(node);
    }
  }
}

async function addNode(state: StageState, id: string, source: SolidSource): Promise<void> {
  const node = buildSolidNode(await buildModel(state, source));

  if (!state.nodes.has(id)) {
    disposeSolidNode(node);
    return;
  }

  state.nodes.set(id, node);
  state.scene.add(node.anchor);
  render(state);
}

async function buildModel(state: StageState, source: SolidSource): Promise<Object3D> {
  if (source.kind === "pieces") {
    return buildPieceGroup(source.pieces, state.readColor);
  }

  const model = await state.loader.loadAsync(`/models/${source.path}.glb`);

  return model.scene;
}

function render(state: StageState): void {
  if (state.animationFrameId !== null) {
    cancelAnimationFrame(state.animationFrameId);
    state.animationFrameId = null;
  }

  if (document.hidden) {
    return;
  }

  const isMoving = !state.reducedMotion.matches;
  const turn = isMoving
    ? performance.now() * TURN_IN_RADIANS_PER_MILLISECOND
    : RESTING_TURN_IN_RADIANS;
  const height = state.camera.top;
  let hasVisibleNode = false;

  for (const { id, center, sideInPixels, isVisible } of state.placements) {
    const node = state.nodes.get(id);

    if (!node) {
      continue;
    }

    node.anchor.visible = isVisible;
    node.anchor.position.set(center.x, height - center.y, 0);
    node.anchor.scale.setScalar(sideInPixels);
    node.spin.rotation.y = turn;
    hasVisibleNode ||= isVisible;
  }

  state.renderer.render(state.scene, state.camera);

  if (hasVisibleNode && isMoving) {
    state.animationFrameId = requestAnimationFrame(() => render(state));
  }
}

function dispose(state: StageState): void {
  if (state.animationFrameId !== null) {
    cancelAnimationFrame(state.animationFrameId);
  }

  state.placements = [];
  removeStaleNodes(state);
  state.renderer.dispose();
  state.renderer.forceContextLoss();
  state.renderer.domElement.remove();
}
