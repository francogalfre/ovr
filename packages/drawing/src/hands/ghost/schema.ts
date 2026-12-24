import type { Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from "three";
import type { PerspectiveCamera, WebGLRenderer } from "three";

import type { PixelSize } from "@ovr/contracts/overlay/schema";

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

export type SkinRequest = { hasNails: boolean; behind: WebGLRenderTarget; resolution: Vector2 };
