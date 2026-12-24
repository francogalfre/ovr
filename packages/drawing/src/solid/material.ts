import { Color, DoubleSide, MeshStandardMaterial } from "three";
import type { MeshStandardMaterialParameters } from "three";

import type { SolidMaterial } from "@ovr/contracts/object/scene";

const SCREEN_GLOW_RATIO = 0.35;

const SURFACES = {
  plastic: { roughness: 0.45, metalness: 0 },
  metal: { roughness: 0.3, metalness: 0.85 },
  wood: { roughness: 0.65, metalness: 0 },
  glass: { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45, depthWrite: false },
  rubber: { roughness: 0.9, metalness: 0 },
  fabric: { roughness: 1, metalness: 0 },
  screen: { roughness: 0.2, metalness: 0 },
} satisfies Record<SolidMaterial, MeshStandardMaterialParameters>;

export function buildMaterial(kind: SolidMaterial, color: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    ...SURFACES[kind],
    color: new Color(color),
    side: DoubleSide,
  });

  if (kind === "screen") {
    material.emissive = new Color(color).multiplyScalar(SCREEN_GLOW_RATIO);
  }

  return material;
}
