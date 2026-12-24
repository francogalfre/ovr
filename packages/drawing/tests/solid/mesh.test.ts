import { describe, expect, test } from "bun:test";

import { Box3, Mesh, MeshStandardMaterial, Vector3 } from "three";
import type { BufferGeometry, Group } from "three";

import type { Piece } from "@ovr/contracts/object/scene";

import { MAXIMUM_TRIANGLE_COUNT_PER_OBJECT } from "@ovr/drawing/solid/limits";
import { buildPieceGroup } from "@ovr/drawing/solid/mesh";

import { BOX_PIECE } from "@ovr/drawing/tests/solid/fakes";

const RED = "#ff0000";

const BASE = {
  position: BOX_PIECE.position,
  rotation: BOX_PIECE.rotation,
  color: BOX_PIECE.color,
  material: BOX_PIECE.material,
  copies: BOX_PIECE.copies,
};

function build(pieces: readonly Piece[]): Group {
  return buildPieceGroup(pieces, () => RED);
}

function listMeshes(group: Group): Mesh[] {
  return group.children.filter((child) => child instanceof Mesh);
}

function countTriangles(group: Group): number {
  return listMeshes(group).reduce(
    (total, mesh) => total + mesh.geometry.getAttribute("position").count / 3,
    0,
  );
}

function measure(group: Group): number[] {
  return new Box3().setFromObject(group).getSize(new Vector3()).toArray().map(Math.round);
}

function listFaceAgreements(geometry: BufferGeometry): number[] {
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");

  return Array.from({ length: positions.count / 3 }, (_, face) => {
    const corners = [0, 1, 2].map((corner) =>
      new Vector3().fromBufferAttribute(positions, face * 3 + corner),
    );
    const [first = new Vector3(), second = new Vector3(), third = new Vector3()] = corners;
    const winding = new Vector3().crossVectors(second.sub(first), third.sub(first));

    return winding.dot(new Vector3().fromBufferAttribute(normals, face * 3));
  });
}

const SOLIDS: readonly Piece[] = [
  { ...BOX_PIECE, size: [10, 10, 10, 2] },
  { ...BOX_PIECE, solid: "sphere" },
  { ...BOX_PIECE, solid: "cylinder" },
  { ...BOX_PIECE, solid: "cone" },
  { ...BOX_PIECE, solid: "capsule", size: [10, 30, 10] },
  { ...BOX_PIECE, solid: "torus", size: [20, 4, 180] },
  {
    ...BOX_PIECE,
    solid: "tube",
    size: [2],
    points: [
      [0, 0, 0],
      [20, 0, 0],
      [20, 20, 0],
    ],
  },
  {
    ...BOX_PIECE,
    solid: "curve",
    size: [2],
    points: [
      [0, 0, 0],
      [10, 10, 0],
      [20, 0, 0],
    ],
  },
  {
    ...BASE,
    solid: "lathe",
    points: [
      [0, 0],
      [10, 0],
      [8, 20],
    ],
  },
];

describe("buildPieceGroup", () => {
  test("builds every solid", () => {
    for (const piece of SOLIDS) {
      expect(countTriangles(build([piece]))).toBeGreaterThan(0);
    }
  });

  test("gives each solid its size", () => {
    expect(measure(build([{ ...BOX_PIECE, solid: "capsule", size: [10, 30, 10] }]))).toEqual([
      10, 30, 10,
    ]);
    expect(measure(build([{ ...BOX_PIECE, size: [30, 20, 8, 2] }]))).toEqual([30, 20, 8]);
  });

  test("merges the pieces of one color and material", () => {
    const group = build([
      BOX_PIECE,
      { ...BOX_PIECE, position: [20, 0, 0] },
      { ...BOX_PIECE, material: "metal", color: "#00ff00" },
    ]);
    const colors = listMeshes(group).map((mesh) =>
      mesh.material instanceof MeshStandardMaterial ? mesh.material.color.getHexString() : "",
    );

    expect(colors).toEqual(["ff0000", "00ff00"]);
  });

  test("keeps repeated pieces under the triangle budget", () => {
    const repeated: Piece = {
      ...BOX_PIECE,
      solid: "sphere",
      copies: [{ kind: "grid", count: [24, 24, 1], step: [1, 1, 1] }],
    };

    const group = build([repeated, repeated, repeated]);

    expect(countTriangles(group)).toBeLessThanOrEqual(MAXIMUM_TRIANGLE_COUNT_PER_OBJECT);
  });

  test("drops a piece with no drawable geometry and keeps the others", () => {
    const stuck: Piece = {
      ...BASE,
      solid: "curve",
      size: [2],
      points: [
        [1, 1, 1],
        [1, 1, 1],
      ],
    };

    const broken: Piece = { ...BOX_PIECE, size: [Number.NaN, 10, 10] };
    const group = build([stuck, BOX_PIECE, broken]);

    expect(countTriangles(group)).toBe(countTriangles(build([BOX_PIECE])));
  });

  test("spends the triangle budget on the large pieces first", () => {
    const beads: Piece = {
      ...BASE,
      solid: "sphere",
      size: [1, 1, 1],
      color: "red",
      copies: [{ kind: "grid", count: [8, 8, 2], step: [2, 2, 2] }],
    };
    const body: Piece = { ...BASE, solid: "sphere", size: [40, 40, 40], color: "blue" };
    const alone = countTriangles(build([body]));
    const group = build([beads, beads, beads, body]);

    expect(countTriangles(group)).toBeLessThanOrEqual(MAXIMUM_TRIANGLE_COUNT_PER_OBJECT);
    expect(measure(group)).toEqual([40, 40, 40]);
    expect(countTriangles(group)).toBeGreaterThan(alone);
  });

  test("keeps a mirrored surface facing outward", () => {
    const mirrored = build([
      { ...BOX_PIECE, position: [20, 0, 0], copies: [{ kind: "mirror", axis: "x" }] },
    ]);
    const geometry = listMeshes(mirrored).flatMap((mesh) => [mesh.geometry]);
    const agreements = geometry.flatMap((merged) => listFaceAgreements(merged));

    expect(agreements).toHaveLength(24);
    expect(agreements.every((agreement) => agreement > 0)).toBe(true);
  });
});
