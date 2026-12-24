// Hands are drawn opaque off screen and composited once, so a hand never shows through itself.
import {
  DepthTexture,
  DoubleSide,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from "three";
import type { IUniform, PerspectiveCamera, WebGLRenderer } from "three";

import type { PixelSize } from "@ovr/contracts/overlay/schema";

import { COMPOSITE_FRAGMENT, COMPOSITE_VERTEX } from "@ovr/drawing/hands/ghost/composite";
import { BODY_FRAGMENT, SKIN_VERTEX } from "@ovr/drawing/hands/ghost/skin";

const CREASE_AMOUNT = 1.9;

const SAMPLE_COUNT = 4;

export type GhostFrame = {
  camera: PerspectiveCamera;
  hands: Scene;
  occluders: Scene;
  pixelsPerMeter: number;
  lift: number;
};

export type Skin = { readonly material: ShaderMaterial; fade: (opacity: number) => void };

export type Ghost = {
  createSkin: (hasNails: boolean) => Skin;
  resize: (size: PixelSize) => void;
  render: (renderer: WebGLRenderer, frame: GhostFrame) => void;
  dispose: () => void;
};

export function createGhost(): Ghost {
  const resolution = new Vector2(1, 1);
  const behind = createTarget(0);
  const hands = createTarget(SAMPLE_COUNT);
  const uniforms = {
    hands: { value: hands.texture },
    depth: { value: hands.depthTexture },
    resolution: { value: resolution },
    scale: { value: 1 },
    near: { value: 0.1 },
    far: { value: 10 },
    unit: { value: 1 },
    lift: { value: 0 },
  };
  const composite = createComposite(uniforms);
  const screen = new Scene().add(new Mesh(new PlaneGeometry(2, 2), composite));
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    createSkin: (hasNails) => createSkin({ hasNails, behind, resolution }),
    resize: ({ width, height }) => {
      resolution.set(width, height);
      behind.setSize(width, height);
      hands.setSize(width, height);
      uniforms.scale.value = Math.max(1, width / 720);
    },
    render: (renderer, frame) => {
      uniforms.near.value = frame.camera.near;
      uniforms.far.value = frame.camera.far;
      uniforms.unit.value = frame.pixelsPerMeter;
      uniforms.lift.value = frame.lift;
      renderer.setClearColor(0x000000, 0);
      renderInto(renderer, behind, frame.occluders, frame.camera);
      renderInto(renderer, hands, frame.hands, frame.camera);
      renderInto(renderer, null, screen, flat);
    },
    dispose: () => {
      behind.dispose();
      hands.dispose();
      composite.dispose();
    },
  };
}

function createTarget(samples: number): WebGLRenderTarget {
  const target = new WebGLRenderTarget(1, 1, { samples, minFilter: LinearFilter });

  target.depthTexture = new DepthTexture(1, 1);

  return target;
}

function createComposite(uniforms: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: COMPOSITE_VERTEX,
    fragmentShader: COMPOSITE_FRAGMENT,
    uniforms,
    premultipliedAlpha: true,
    transparent: true,
    depthTest: false,
  });
}

type SkinRequest = { hasNails: boolean; behind: WebGLRenderTarget; resolution: Vector2 };

function createSkin({ hasNails, behind, resolution }: SkinRequest): Skin {
  const opacity = { value: 1 };
  const material = new ShaderMaterial({
    vertexShader: SKIN_VERTEX,
    fragmentShader: BODY_FRAGMENT,
    uniforms: {
      opacity,
      nails: { value: hasNails ? 1 : 0 },
      creaseAmount: { value: CREASE_AMOUNT },
      occluder: { value: behind.depthTexture },
      resolution: { value: resolution },
    },
    side: DoubleSide,
  });

  return {
    material,
    fade: (next) => {
      opacity.value = next;
    },
  };
}

function renderInto(
  renderer: WebGLRenderer,
  target: WebGLRenderTarget | null,
  scene: Scene,
  camera: PerspectiveCamera | OrthographicCamera,
): void {
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
}
