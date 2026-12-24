// A short forearm that fades away, so a hand comes from somewhere instead of floating.
import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from "three";
import type { Material } from "three";

import { buildBasis, smoothstep } from "@ovr/drawing/hands/vector";

const RING_COUNT = 32;

const LENGTH_IN_METERS = 0.2;

export type Arm = { readonly mesh: Mesh; aim: (direction: Vector3) => void };

export function createArm(material: Material, loop: readonly Vector3[]): Arm {
  const geometry = buildTube(loop.length);
  const mesh = new Mesh(geometry, material);

  mesh.frustumCulled = false;

  return {
    mesh,
    aim: (direction) => bendTube(geometry, loop, direction.clone().normalize()),
  };
}

function buildTube(sides: number): BufferGeometry {
  const geometry = new BufferGeometry();
  const count = (RING_COUNT + 1) * sides;
  const fade = new Float32Array(count);
  const index: number[] = [];

  for (let at = 0; at < count; at += 1) {
    const ring = Math.floor(at / sides);
    const next = ring * sides + (((at % sides) + 1) % sides);

    fade[at] = smoothstep(0.25, 0.95, ring / RING_COUNT);

    if (ring < RING_COUNT) {
      index.push(at, at + sides, next, next, at + sides, next + sides);
    }
  }

  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("fade", new BufferAttribute(fade, 1));
  geometry.setIndex(index);

  return geometry;
}

function bendTube(geometry: BufferGeometry, loop: readonly Vector3[], toward: Vector3): void {
  const position = geometry.getAttribute("position");
  const centroid = loop
    .reduce((sum, point) => sum.add(point), new Vector3())
    .multiplyScalar(1 / loop.length);
  const down = new Vector3(0, -1, 0);
  const travelled = centroid.clone().add(new Vector3(0, 0.0025, 0));

  for (let ring = 0; ring <= RING_COUNT; ring += 1) {
    const ratio = ring / RING_COUNT;
    const way = down
      .clone()
      .lerp(toward, smoothstep(0, 0.55, ratio))
      .normalize();

    if (ring > 0) {
      travelled.addScaledVector(way, LENGTH_IN_METERS / RING_COUNT);
    }

    for (const [side, point] of loop.entries()) {
      const offset = point.clone().sub(centroid);
      const vertex = travelled.clone().add(ringOffset(offset, way, ratio));

      position.setXYZ(ring * loop.length + side, vertex.x, vertex.y, vertex.z);
    }
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

function ringOffset(offset: Vector3, way: Vector3, ratio: number): Vector3 {
  const frame = buildBasis(way, new Vector3(0, 0, 1));
  const angle = Math.atan2(offset.z, offset.x);
  const wide = 0.0275 + 0.012 * smoothstep(0.1, 1, ratio);
  const thick = 0.0195 + 0.015 * smoothstep(0.1, 1, ratio);
  const ellipse = frame.x
    .clone()
    .multiplyScalar(-Math.cos(angle) * wide)
    .addScaledVector(frame.z, Math.sin(angle) * thick);

  return offset
    .clone()
    .multiplyScalar(0.985)
    .lerp(ellipse, smoothstep(0, 0.35, ratio));
}
