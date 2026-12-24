import {
  BoxGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import type { BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import type { Piece } from "@ovr/contracts/object/scene";

import { RADIANS_PER_DEGREE } from "@ovr/drawing/solid/angles";
import { buildExtrudedPath } from "@ovr/drawing/solid/extrusion";
import { MANY_COPY_COUNT } from "@ovr/drawing/solid/limits";
import type { Detail } from "@ovr/drawing/solid/schema";
import { buildTubeGeometries } from "@ovr/drawing/solid/tube";

const FINE_DETAIL: Detail = {
  aroundSegments: 28,
  sphereRings: 18,
  torusRingSegments: 40,
  crossSectionSegments: 12,
  cornerSegments: 2,
};

const COARSE_DETAIL: Detail = {
  aroundSegments: 12,
  sphereRings: 8,
  torusRingSegments: 20,
  crossSectionSegments: 8,
  cornerSegments: 1,
};

const FULL_TURN_IN_DEGREES = 360;

export function buildPieceGeometries(piece: Piece, copyCount: number): BufferGeometry[] {
  const detail = copyCount > MANY_COPY_COUNT ? COARSE_DETAIL : FINE_DETAIL;

  if (piece.solid === "tube" || piece.solid === "curve") {
    const [thickness] = piece.size;

    return buildTubeGeometries({
      points: piece.points,
      thickness,
      isSmooth: piece.solid === "curve",
      radialSegments: detail.crossSectionSegments,
    });
  }

  return [buildGeometry(piece, detail)];
}

function buildGeometry(
  piece: Exclude<Piece, { solid: "tube" | "curve" }>,
  detail: Detail,
): BufferGeometry {
  switch (piece.solid) {
    case "box":
      return buildBox(piece.size, detail);
    case "sphere":
      return new SphereGeometry(0.5, detail.aroundSegments, detail.sphereRings).scale(
        ...trim(piece.size),
      );
    case "cylinder":
      return new CylinderGeometry(0.5, 0.5, 1, detail.aroundSegments).scale(...trim(piece.size));
    case "cone":
      return new ConeGeometry(0.5, 1, detail.aroundSegments).scale(...trim(piece.size));
    case "capsule":
      return buildCapsule(piece.size, detail);
    case "torus":
      return buildTorus(piece.size, detail);
    case "lathe":
      return new LatheGeometry(
        piece.points.map(([radius, height]) => new Vector2(radius, height)),
        detail.aroundSegments,
      );
    case "extrude":
      return buildExtrudedPath(piece.path, piece.size);
  }
}

function trim([width, height, depth]: readonly [number, number, number, ...number[]]) {
  return [width, height, depth] as const;
}

function buildBox(size: Extract<Piece, { solid: "box" }>["size"], detail: Detail): BufferGeometry {
  const [width, height, depth, corner = 0] = size;
  const radius = Math.min(corner, Math.min(width, height, depth) / 2);

  return radius > 0
    ? new RoundedBoxGeometry(width, height, depth, detail.cornerSegments, radius)
    : new BoxGeometry(width, height, depth);
}

function buildCapsule(
  size: Extract<Piece, { solid: "capsule" }>["size"],
  detail: Detail,
): BufferGeometry {
  const [width, height, depth] = size;
  const straight = Math.max(height / width - 1, 0);

  return new CapsuleGeometry(0.5, straight, detail.sphereRings / 2, detail.aroundSegments).scale(
    width,
    height / (straight + 1),
    depth,
  );
}

function buildTorus(
  size: Extract<Piece, { solid: "torus" }>["size"],
  detail: Detail,
): BufferGeometry {
  const [diameter, thickness, arc = FULL_TURN_IN_DEGREES] = size;
  const sweep = Math.min(Math.abs(arc), FULL_TURN_IN_DEGREES) * RADIANS_PER_DEGREE;

  return new TorusGeometry(
    diameter / 2,
    thickness / 2,
    detail.crossSectionSegments,
    detail.torusRingSegments,
    sweep,
  );
}
