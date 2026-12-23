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

import { buildExtrudedPath } from "@/solid/extrusion";
import { MANY_COPY_COUNT } from "@/solid/limits";
import type { Detail } from "@/solid/schema";
import { buildTubeGeometries } from "@/solid/tube";

const FINE_DETAIL: Detail = { round: 28, rings: 18, tube: 40, side: 12, corner: 2 };

const COARSE_DETAIL: Detail = { round: 12, rings: 8, tube: 20, side: 8, corner: 1 };

const RADIANS_PER_DEGREE = Math.PI / 180;

const FULL_TURN_IN_DEGREES = 360;

export function buildPieceGeometries(piece: Piece, copyCount: number): BufferGeometry[] {
  const detail = copyCount > MANY_COPY_COUNT ? COARSE_DETAIL : FINE_DETAIL;

  if (piece.solid === "tube" || piece.solid === "curve") {
    const [thickness] = piece.size;

    return buildTubeGeometries({
      points: piece.points,
      thickness,
      isSmooth: piece.solid === "curve",
      radialSegments: detail.side,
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
      return new SphereGeometry(0.5, detail.round, detail.rings).scale(...trim(piece.size));
    case "cylinder":
      return new CylinderGeometry(0.5, 0.5, 1, detail.round).scale(...trim(piece.size));
    case "cone":
      return new ConeGeometry(0.5, 1, detail.round).scale(...trim(piece.size));
    case "capsule":
      return buildCapsule(piece.size, detail);
    case "torus":
      return buildTorus(piece.size, detail);
    case "lathe":
      return new LatheGeometry(
        piece.points.map(([radius, height]) => new Vector2(radius, height)),
        detail.round,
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
    ? new RoundedBoxGeometry(width, height, depth, detail.corner, radius)
    : new BoxGeometry(width, height, depth);
}

function buildCapsule(
  size: Extract<Piece, { solid: "capsule" }>["size"],
  detail: Detail,
): BufferGeometry {
  const [width, height, depth] = size;
  const straight = Math.max(height / width - 1, 0);

  return new CapsuleGeometry(0.5, straight, detail.rings / 2, detail.round).scale(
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

  return new TorusGeometry(diameter / 2, thickness / 2, detail.side, detail.tube, sweep);
}
