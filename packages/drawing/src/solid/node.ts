import {
  Box3,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Texture,
  Vector3,
} from "three";
import type { Material, Object3D } from "three";

import type { SolidNode } from "@ovr/drawing/solid/schema";

const VIEW_TILT_IN_RADIANS = 0.42;

const FLAT_VIEW_TILT_IN_RADIANS = 0.85;

const FLAT_HEIGHT_RATIO = 0.25;

const FILL_RATIO = 0.92;

const SHADOW_SPREAD = 1.3;

const SHADOW_DEPTH_RATIO = 0.35;

const SHADOW_TEXTURE_SIZE = 128;

const SHADOW_OPACITY = 0.45;

export function buildSolidNode(model: Object3D, appearedAtInMilliseconds: number): SolidNode {
  model.removeFromParent();

  const bounds = new Box3().setFromObject(model);
  const size = bounds.getSize(new Vector3());
  const footprint = Math.hypot(size.x, size.z);
  const isFlat = size.y < FLAT_HEIGHT_RATIO * Math.max(size.x, size.z);
  const tiltAngle = isFlat ? FLAT_VIEW_TILT_IN_RADIANS : VIEW_TILT_IN_RADIANS;
  const height = size.y * Math.cos(tiltAngle) + footprint * Math.sin(tiltAngle);
  const scale = FILL_RATIO / Math.max(footprint, height);
  const fitted = new Group();

  fitted.add(model);
  fitted.scale.setScalar(scale);
  fitted.position.copy(bounds.getCenter(new Vector3())).multiplyScalar(-scale);

  const spin = new Group();
  const tilt = new Group();
  const anchor = new Group();
  const shadow = buildContactShadow(
    size.x * scale * SHADOW_SPREAD,
    Math.max(size.z, size.x * SHADOW_DEPTH_RATIO) * scale * SHADOW_SPREAD,
  );

  shadow.position.y = (-size.y * scale) / 2;
  spin.add(shadow, fitted);
  tilt.rotation.x = tiltAngle;
  tilt.add(spin);
  anchor.add(tilt);

  return { anchor, spin, appearedAtInMilliseconds };
}

function buildContactShadow(width: number, depth: number): Mesh {
  const canvas = document.createElement("canvas");

  canvas.width = SHADOW_TEXTURE_SIZE;
  canvas.height = SHADOW_TEXTURE_SIZE;

  const context = canvas.getContext("2d");
  const half = SHADOW_TEXTURE_SIZE / 2;

  if (context !== null) {
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);

    gradient.addColorStop(0, "black");
    gradient.addColorStop(1, "transparent");
    context.fillStyle = gradient;
    context.fillRect(0, 0, SHADOW_TEXTURE_SIZE, SHADOW_TEXTURE_SIZE);
  }

  const material = new MeshBasicMaterial({
    map: new CanvasTexture(canvas),
    transparent: true,
    opacity: SHADOW_OPACITY,
    depthWrite: false,
  });
  const shadow = new Mesh(new PlaneGeometry(width, depth), material);

  shadow.rotation.x = -Math.PI / 2;

  return shadow;
}

export function disposeSolidNode(node: SolidNode): void {
  node.anchor.removeFromParent();
  node.anchor.traverse((child) => {
    if (child instanceof Mesh) {
      child.geometry.dispose();
      [child.material].flat().forEach(disposeMaterial);
    }
  });
}

function disposeMaterial(material: Material): void {
  for (const property of Object.values(material)) {
    if (property instanceof Texture) {
      property.dispose();
    }
  }

  material.dispose();
}
