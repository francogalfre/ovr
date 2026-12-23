import { Float32BufferAttribute, BufferGeometry, Group, Mesh } from "three";
import type { Matrix4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Piece } from "@ovr/contracts/object/scene";

import { listPieceMatrices } from "@/solid/copies";
import { buildPieceGeometries } from "@/solid/geometry";
import { MAXIMUM_COPY_COUNT_PER_OBJECT, MAXIMUM_TRIANGLE_COUNT_PER_OBJECT } from "@/solid/limits";
import { buildMaterial } from "@/solid/material";
import type { Budget, MeshBucket } from "@/solid/schema";

const HEX_COLOR_PREFIX = "#";

const VERTICES_PER_TRIANGLE = 3;

export function buildPieceGroup(
  pieces: readonly Piece[],
  readColor: (name: string) => string,
): Group {
  const buckets = new Map<string, MeshBucket>();
  const budget: Budget = {
    triangles: MAXIMUM_TRIANGLE_COUNT_PER_OBJECT,
    copies: MAXIMUM_COPY_COUNT_PER_OBJECT,
  };

  for (const piece of pieces) {
    addPiece(piece, buckets, budget);
  }

  return buildGroup(buckets, readColor);
}

function addPiece(piece: Piece, buckets: Map<string, MeshBucket>, budget: Budget): void {
  const matrices = listPieceMatrices(piece).slice(0, budget.copies);
  const key = `${piece.material} ${piece.color}`;
  const bucket = buckets.get(key) ?? { material: piece.material, color: piece.color, parts: [] };

  for (const geometry of buildPieceGeometries(piece, matrices.length)) {
    const flat = flattenGeometry(geometry);
    const triangleCount = flat.getAttribute("position").count / VERTICES_PER_TRIANGLE;
    const fitting = matrices.slice(0, Math.floor(budget.triangles / Math.max(triangleCount, 1)));

    budget.triangles -= triangleCount * fitting.length;
    bucket.parts.push(...fitting.map((matrix) => placeGeometry(flat, matrix)));
    flat.dispose();
  }

  budget.copies -= matrices.length;
  buckets.set(key, bucket);
}

function flattenGeometry(geometry: BufferGeometry): BufferGeometry {
  const unindexed = geometry.index === null ? geometry : geometry.toNonIndexed();
  const flat = new BufferGeometry();

  flat.setAttribute("position", unindexed.getAttribute("position").clone());
  flat.setAttribute("normal", unindexed.getAttribute("normal").clone());
  unindexed.dispose();
  geometry.dispose();

  return flat;
}

function placeGeometry(geometry: BufferGeometry, matrix: Matrix4): BufferGeometry {
  const placed = geometry.clone().applyMatrix4(matrix);

  return matrix.determinant() < 0 ? reverseWinding(placed) : placed;
}

function reverseWinding(geometry: BufferGeometry): BufferGeometry {
  for (const name of ["position", "normal"]) {
    const attribute = geometry.getAttribute(name);
    const values = Array.from(attribute.array);

    for (let start = 0; start < values.length; start += VERTICES_PER_TRIANGLE ** 2) {
      const second = values.slice(start + 3, start + 6);

      values.splice(start + 3, 3, ...values.slice(start + 6, start + 9));
      values.splice(start + 6, 3, ...second);
    }

    geometry.setAttribute(name, new Float32BufferAttribute(values, 3));
  }

  return geometry;
}

function buildGroup(
  buckets: ReadonlyMap<string, MeshBucket>,
  readColor: (name: string) => string,
): Group {
  const group = new Group();

  for (const { material, color, parts } of buckets.values()) {
    if (parts.length === 0) {
      continue;
    }

    const paint = color.startsWith(HEX_COLOR_PREFIX) ? color : readColor(color);

    group.add(new Mesh(mergeGeometries(parts), buildMaterial(material, paint)));
    parts.forEach((part) => part.dispose());
  }

  return group;
}
