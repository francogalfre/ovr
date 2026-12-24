import { Group, Mesh } from "three";
import type { BufferGeometry, Matrix4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Piece } from "@ovr/contracts/object/scene";

import {
  MAXIMUM_COPY_COUNT_PER_OBJECT,
  MAXIMUM_TRIANGLE_COUNT_PER_OBJECT,
} from "@ovr/drawing/solid/limits";
import { buildMaterial } from "@ovr/drawing/solid/material";
import { buildPart } from "@ovr/drawing/solid/part";
import type { Budget, MeshBucket, MeshPart, VertexAttribute } from "@ovr/drawing/solid/schema";

const HEX_COLOR_PREFIX = "#";

const VERTICES_PER_TRIANGLE = 3;

const SECOND_CORNER_OFFSET = 1;

const THIRD_CORNER_OFFSET = 2;

export function buildPieceGroup(
  pieces: readonly Piece[],
  readColor: (name: string) => string,
): Group {
  const buckets = new Map<string, MeshBucket>();
  const budget: Budget = {
    triangles: MAXIMUM_TRIANGLE_COUNT_PER_OBJECT,
    copies: MAXIMUM_COPY_COUNT_PER_OBJECT,
  };
  const largestFirst = pieces
    .flatMap(buildPart)
    .toSorted((first, second) => second.areaInSquareUnits - first.areaInSquareUnits);

  for (const part of largestFirst) {
    addPart(part, buckets, budget);
  }

  return buildGroup(buckets, readColor);
}

function addPart(part: MeshPart, buckets: Map<string, MeshBucket>, budget: Budget): void {
  const { piece, geometries } = part;
  const matrices = part.matrices.slice(0, budget.copies);
  const key = `${piece.material} ${piece.color}`;
  const bucket = buckets.get(key) ?? { material: piece.material, color: piece.color, parts: [] };

  for (const geometry of geometries) {
    const triangleCount = geometry.getAttribute("position").count / VERTICES_PER_TRIANGLE;
    const fitting = matrices.slice(0, Math.floor(budget.triangles / triangleCount));

    budget.triangles -= triangleCount * fitting.length;
    bucket.parts.push(...fitting.map((matrix) => placeGeometry(geometry, matrix)));
    geometry.dispose();
  }

  budget.copies -= matrices.length;
  buckets.set(key, bucket);
}

function placeGeometry(geometry: BufferGeometry, matrix: Matrix4): BufferGeometry {
  const placed = geometry.clone().applyMatrix4(matrix);

  return matrix.determinant() < 0 ? reverseWinding(placed) : placed;
}

function reverseWinding(geometry: BufferGeometry): BufferGeometry {
  for (const name of ["position", "normal"]) {
    const attribute = geometry.getAttribute(name);

    for (let start = 0; start < attribute.count; start += VERTICES_PER_TRIANGLE) {
      swapVertices(attribute, start + SECOND_CORNER_OFFSET, start + THIRD_CORNER_OFFSET);
    }
  }

  return geometry;
}

function swapVertices(attribute: VertexAttribute, first: number, second: number): void {
  for (let component = 0; component < attribute.itemSize; component += 1) {
    const kept = attribute.getComponent(first, component);

    attribute.setComponent(first, component, attribute.getComponent(second, component));
    attribute.setComponent(second, component, kept);
  }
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
