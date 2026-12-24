import {
  DirectionalLight,
  HemisphereLight,
  NeutralToneMapping,
  OrthographicCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from "three";
import type { Texture } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import type { PixelSize } from "@ovr/contracts/overlay/schema";

import { buildSolidNode, disposeSolidNode } from "@ovr/drawing/solid/node";
import type {
  SolidNode,
  SolidPlacement,
  Stage,
  StageEnvironment,
  StageState,
  SunSetting,
} from "@ovr/drawing/solid/schema";

const TURN_IN_RADIANS_PER_MILLISECOND = 0.0006;

const RESTING_TURN_IN_RADIANS = 0.6;

const CAMERA_DISTANCE_IN_PIXELS = 5000;

const MAXIMUM_PIXEL_RATIO = 2;

const FRAME_INTERVAL_IN_MILLISECONDS = 1000 / 30;

const FRAME_JITTER_IN_MILLISECONDS = 4;

const SKY_LIGHT = { intensity: 0.7, groundBrightness: 0.4 } as const;

const SUN_LIGHT = { intensity: 1.7, direction: [0.5, 1, 0.8] } as const;

const RIM_LIGHT = { intensity: 1.2, direction: [-0.8, 0.4, -0.6] } as const;

const ENVIRONMENT = { intensity: 0.7, blur: 0.04 } as const;

export function createStage(container: HTMLElement, environment: StageEnvironment): Stage {
  const state = createState(environment);
  const canvas = state.renderer.domElement;
  const redraw = (): void => invalidate(state);
  const reportLoss = (event: Event): void => {
    event.preventDefault();
    environment.onContextLost();
  };

  environment.document.addEventListener("visibilitychange", redraw);
  environment.reducedMotion.addEventListener("change", redraw);
  canvas.addEventListener("webglcontextlost", reportLoss);
  container.append(canvas);

  return {
    show: (placements, canvasSize) => show(state, placements, canvasSize),
    dispose: () => {
      environment.document.removeEventListener("visibilitychange", redraw);
      environment.reducedMotion.removeEventListener("change", redraw);
      canvas.removeEventListener("webglcontextlost", reportLoss);
      dispose(state);
    },
  };
}

function createState(environment: StageEnvironment): StageState {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });

  renderer.setPixelRatio(Math.min(environment.pixelRatio, MAXIMUM_PIXEL_RATIO));
  renderer.domElement.className = "size-full";
  renderer.toneMapping = NeutralToneMapping;

  return {
    environment,
    renderer,
    scene: buildLitScene(renderer),
    camera: new OrthographicCamera(),
    nodes: new Map(),
    placements: [],
    animationFrameId: null,
    drawnAtInMilliseconds: 0,
    isDirty: false,
    signature: "",
    canvasSize: { width: 0, height: 0 },
  };
}

function buildLitScene(renderer: WebGLRenderer): Scene {
  const scene = new Scene();
  const sky = new HemisphereLight();

  sky.groundColor.setScalar(SKY_LIGHT.groundBrightness);
  sky.intensity = SKY_LIGHT.intensity;
  scene.add(sky, buildSun(SUN_LIGHT), buildSun(RIM_LIGHT));
  scene.environment = buildReflections(renderer);
  scene.environmentIntensity = ENVIRONMENT.intensity;

  return scene;
}

function buildSun({ intensity, direction }: SunSetting): DirectionalLight {
  const sun = new DirectionalLight();

  sun.intensity = intensity;
  sun.position.set(...direction);

  return sun;
}

function buildReflections(renderer: WebGLRenderer): Texture {
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const { texture } = generator.fromScene(room, ENVIRONMENT.blur);

  room.dispose();
  generator.dispose();

  return texture;
}

function show(state: StageState, placements: readonly SolidPlacement[], size: PixelSize): void {
  const signature = describePlacements(placements, size);

  if (signature === state.signature) {
    return;
  }

  state.signature = signature;
  state.placements = placements;
  resize(state, size);
  removeStaleNodes(state);
  addNewNodes(state);
  invalidate(state);
}

function describePlacements(placements: readonly SolidPlacement[], size: PixelSize): string {
  const described = placements.map(({ id, center, sideInPixels, isVisible }) =>
    [id, center.x, center.y, sideInPixels, isVisible].join(","),
  );

  return [size.width, size.height, ...described].join(";");
}

function resize(state: StageState, size: PixelSize): void {
  if (size.width === state.canvasSize.width && size.height === state.canvasSize.height) {
    return;
  }

  state.canvasSize = size;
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
}

function removeStaleNodes(state: StageState): void {
  const currentIds = new Set(state.placements.map((placement) => placement.id));

  for (const [id, node] of state.nodes) {
    if (!currentIds.has(id)) {
      state.nodes.delete(id);
      disposeSolidNode(node);
    }
  }
}

function addNewNodes(state: StageState): void {
  for (const { id, model } of state.placements) {
    if (!state.nodes.has(id)) {
      const node = buildSolidNode(model, state.environment.readTimeInMilliseconds());

      state.nodes.set(id, node);
      state.scene.add(node.anchor);
    }
  }
}

function invalidate(state: StageState): void {
  state.isDirty = true;
  scheduleFrame(state);
}

function scheduleFrame(state: StageState): void {
  state.animationFrameId ??= requestAnimationFrame((now) => runFrame(state, now));
}

function runFrame(state: StageState, nowInMilliseconds: number): void {
  state.animationFrameId = null;

  if (state.environment.document.hidden) {
    return;
  }

  const isTurning =
    !state.environment.reducedMotion.matches &&
    state.placements.some((placement) => placement.isVisible);
  const elapsed = nowInMilliseconds - state.drawnAtInMilliseconds;
  const isDue = elapsed >= FRAME_INTERVAL_IN_MILLISECONDS - FRAME_JITTER_IN_MILLISECONDS;

  if (isDue && (isTurning || state.isDirty)) {
    draw(state, nowInMilliseconds);
  }

  if (isTurning || state.isDirty) {
    scheduleFrame(state);
  }
}

function draw(state: StageState, nowInMilliseconds: number): void {
  for (const { id, center, sideInPixels, isVisible } of state.placements) {
    const node = state.nodes.get(id);

    if (node === undefined) {
      continue;
    }

    node.anchor.visible = isVisible;
    node.anchor.position.set(center.x, state.canvasSize.height - center.y, 0);
    node.anchor.scale.setScalar(sideInPixels);
    node.spin.rotation.y = selectTurn(state, node, nowInMilliseconds);
  }

  state.renderer.render(state.scene, state.camera);
  state.drawnAtInMilliseconds = nowInMilliseconds;
  state.isDirty = false;
}

function selectTurn(state: StageState, node: SolidNode, nowInMilliseconds: number): number {
  if (state.environment.reducedMotion.matches) {
    return RESTING_TURN_IN_RADIANS;
  }

  const shownFor = Math.max(nowInMilliseconds - node.appearedAtInMilliseconds, 0);

  return RESTING_TURN_IN_RADIANS + shownFor * TURN_IN_RADIANS_PER_MILLISECOND;
}

function dispose(state: StageState): void {
  if (state.animationFrameId !== null) {
    cancelAnimationFrame(state.animationFrameId);
    state.animationFrameId = null;
  }

  state.placements = [];
  removeStaleNodes(state);
  state.scene.environment?.dispose();
  state.renderer.dispose();
  state.renderer.forceContextLoss();
  state.renderer.domElement.remove();
}
