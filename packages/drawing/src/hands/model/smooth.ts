// Splits every triangle in four on the curved surface its normals describe, so knuckles stay round
// up close.
import { BufferAttribute, BufferGeometry, Vector3 } from "three";

const BULGE_RATIO = 0.125;

const BONES_PER_VERTEX = 4;

type Vertices = {
  positions: number[][];
  normals: number[][];
  bones: number[][];
  weights: number[][];
};

export function smoothGeometry(source: BufferGeometry): BufferGeometry {
  const vertices: Vertices = {
    positions: readAttribute(source, "position", 3),
    normals: readAttribute(source, "normal", 3),
    bones: readAttribute(source, "skinIndex", BONES_PER_VERTEX),
    weights: readAttribute(source, "skinWeight", BONES_PER_VERTEX),
  };
  const index = splitTriangles(source, vertices);

  return buildGeometry(vertices, index);
}

function readAttribute(source: BufferGeometry, name: string, size: number): number[][] {
  const attribute = source.getAttribute(name);

  return Array.from({ length: attribute.count }, (_value, vertex) =>
    Array.from({ length: size }, (_part, part) => attribute.getComponent(vertex, part)),
  );
}

function splitTriangles(source: BufferGeometry, vertices: Vertices): number[] {
  const triangles = source.index;
  const middles = new Map<string, number>();
  const output: number[] = [];

  if (triangles === null) {
    throw new Error("The hand mesh has no triangles");
  }

  const middle = (first: number, second: number): number => {
    const key = first < second ? `${first}:${second}` : `${second}:${first}`;
    const known = middles.get(key);

    if (known !== undefined) {
      return known;
    }

    const added = addMiddle(vertices, first, second);

    middles.set(key, added);

    return added;
  };

  for (let at = 0; at < triangles.count; at += 3) {
    const a = triangles.getX(at);
    const b = triangles.getX(at + 1);
    const c = triangles.getX(at + 2);
    const ab = middle(a, b);
    const bc = middle(b, c);
    const ca = middle(c, a);

    output.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }

  return output;
}

function addMiddle(vertices: Vertices, first: number, second: number): number {
  const start = new Vector3().fromArray(vertices.positions[first] ?? []);
  const end = new Vector3().fromArray(vertices.positions[second] ?? []);
  const startNormal = new Vector3().fromArray(vertices.normals[first] ?? []).normalize();
  const endNormal = new Vector3().fromArray(vertices.normals[second] ?? []).normalize();
  const across = end.clone().sub(start);
  const bulge = startNormal
    .clone()
    .multiplyScalar(across.dot(startNormal))
    .sub(endNormal.clone().multiplyScalar(across.dot(endNormal)));
  const point = start.add(end).multiplyScalar(0.5).addScaledVector(bulge, -BULGE_RATIO);

  vertices.normals.push(startNormal.add(endNormal).normalize().toArray());
  addWeights(vertices, first, second);

  return vertices.positions.push(point.toArray()) - 1;
}

function addWeights(vertices: Vertices, first: number, second: number): void {
  const merged = new Map<number, number>();

  for (const end of [first, second]) {
    for (const [part, bone] of (vertices.bones[end] ?? []).entries()) {
      const weight = (vertices.weights[end]?.[part] ?? 0) / 2;

      merged.set(bone, (merged.get(bone) ?? 0) + weight);
    }
  }

  const top = [...merged].toSorted((left, right) => right[1] - left[1]).slice(0, BONES_PER_VERTEX);
  const total = top.reduce((sum, [, weight]) => sum + weight, 0);
  const parts = Array.from({ length: BONES_PER_VERTEX }, (_value, part) => part);

  vertices.bones.push(parts.map((part) => top[part]?.[0] ?? 0));
  vertices.weights.push(parts.map((part) => (top[part]?.[1] ?? 0) / total));
}

function buildGeometry(vertices: Vertices, index: number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  const set = (name: string, values: ArrayLike<number>, size: number): void => {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
  };

  set("position", vertices.positions.flat(), 3);
  set("normal", vertices.normals.flat(), 3);
  set("skinWeight", vertices.weights.flat(), BONES_PER_VERTEX);
  geometry.setAttribute(
    "skinIndex",
    new BufferAttribute(new Uint16Array(vertices.bones.flat()), BONES_PER_VERTEX),
  );
  geometry.setIndex(index);

  return geometry;
}
