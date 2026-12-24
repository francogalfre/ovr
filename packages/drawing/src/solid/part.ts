import { Box3, BufferGeometry, Mesh, Vector3 } from "three";

import type { Piece } from "@ovr/contracts/object/scene";

import { listPieceMatrices } from "@ovr/drawing/solid/copies";
import { buildPieceGeometries } from "@ovr/drawing/solid/geometry";
import type { MeshPart } from "@ovr/drawing/solid/schema";

export function buildPart(piece: Piece): MeshPart[] {
  const matrices = listPieceMatrices(piece).filter((matrix) =>
    matrix.elements.every(Number.isFinite),
  );
  const geometries = buildPieceGeometries(piece, matrices.length).map(flattenGeometry);

  if (matrices.length === 0 || geometries.length === 0 || !geometries.every(isDrawable)) {
    geometries.forEach((geometry) => geometry.dispose());

    return [];
  }

  return [{ piece, matrices, geometries, areaInSquareUnits: measureArea(geometries) }];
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

function isDrawable(geometry: BufferGeometry): boolean {
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");

  return (
    positions.count > 0 &&
    positions.array.every(Number.isFinite) &&
    normals.array.every(Number.isFinite)
  );
}

function measureArea(geometries: readonly BufferGeometry[]): number {
  const bounds = new Box3();

  for (const geometry of geometries) {
    bounds.expandByObject(new Mesh(geometry));
  }

  const { x, y, z } = bounds.getSize(new Vector3());

  return x * y + y * z + x * z;
}
