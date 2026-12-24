// The open end of the hand mesh, in order, so the forearm can grow out of it without a seam.
import { Vector3 } from "three";
import type { BufferGeometry } from "three";

const WRIST_REACH_IN_METERS = 0.06;

export function listWristLoop(geometry: BufferGeometry): Vector3[] {
  const position = geometry.getAttribute("position");
  const points = new Map<string, Vector3>();
  const keys = Array.from({ length: position.count }, (_value, at) => {
    const point = new Vector3().fromBufferAttribute(position, at);
    const key = point
      .toArray()
      .map((part) => Math.round(part * 1e5))
      .join(",");

    points.set(key, point);

    return key;
  });
  const open = listOpenKeys(geometry, keys);
  const loop = [...new Set(open)]
    .flatMap((key) => points.get(key) ?? [])
    .filter((point) => point.length() < WRIST_REACH_IN_METERS);
  const centroid = loop
    .reduce((sum, point) => sum.add(point), new Vector3())
    .multiplyScalar(1 / loop.length);
  const angle = (point: Vector3): number => Math.atan2(point.z - centroid.z, point.x - centroid.x);

  return loop.toSorted((first, second) => angle(first) - angle(second));
}

function listOpenKeys(geometry: BufferGeometry, keys: readonly string[]): string[] {
  const index = geometry.index;

  if (index === null) {
    throw new Error("The hand mesh has no triangles");
  }

  const edges = new Map<string, number>();

  for (let at = 0; at < index.count; at += 3) {
    const corners = [0, 1, 2].map((part) => keys[index.getX(at + part)] ?? "");

    for (const [part, from] of corners.entries()) {
      const edge = [from, corners[(part + 1) % 3] ?? ""].toSorted().join("|");

      edges.set(edge, (edges.get(edge) ?? 0) + 1);
    }
  }

  return [...edges].filter(([, uses]) => uses === 1).flatMap(([edge]) => edge.split("|"));
}
