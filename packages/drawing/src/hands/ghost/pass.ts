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

import { COMPOSITE_FRAGMENT, COMPOSITE_VERTEX } from "@ovr/drawing/hands/ghost/composite";
import type { Ghost, Skin, SkinRequest } from "@ovr/drawing/hands/ghost/schema";
import { BODY_FRAGMENT, SKIN_VERTEX } from "@ovr/drawing/hands/ghost/skin";

const CREASE_AMOUNT = 1.9;

const BLADE_SOLIDITY = 0.55;

const SAMPLE_COUNT = 4;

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
    createSkin: (kind) => createSkin({ kind, behind, resolution }),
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

function createSkin({ kind, behind, resolution }: SkinRequest): Skin {
  const opacity = { value: 1 };
  const material = new ShaderMaterial({
    vertexShader: SKIN_VERTEX,
    fragmentShader: BODY_FRAGMENT,
    uniforms: {
      opacity,
      nails: { value: kind === "hand" ? 1 : 0 },
      solidity: { value: kind === "blade" ? BLADE_SOLIDITY : 0 },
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
