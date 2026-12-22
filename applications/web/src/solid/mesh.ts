import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
  Vector2,
} from "three";
import type { BufferGeometry } from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";

import type { Piece } from "@ovr/contracts/object/scene";
import { SKETCH_VIEW_BOX_SIZE } from "@ovr/contracts/sketch/schema";

const ROUND_SEGMENTS = 24;

const CURVE_SEGMENTS = 8;

const RADIANS_PER_DEGREE = Math.PI / 180;

export function buildPieceGroup(
  pieces: readonly Piece[],
  readColor: (name: string) => string,
): Group {
  const group = new Group();

  for (const piece of pieces) {
    group.add(buildPieceMesh(piece, readColor(piece.color)));
  }

  return group;
}

function buildPieceMesh(piece: Piece, color: string): Mesh {
  const material = new MeshLambertMaterial({ color: new Color(color), side: DoubleSide });
  const mesh = new Mesh(buildGeometry(piece), material);
  const [x, y, z] = piece.rotation;

  mesh.position.set(...piece.position);
  mesh.rotation.set(x * RADIANS_PER_DEGREE, y * RADIANS_PER_DEGREE, z * RADIANS_PER_DEGREE);

  return mesh;
}

function buildGeometry(piece: Piece): BufferGeometry {
  switch (piece.solid) {
    case "box":
      return new BoxGeometry(...piece.size);
    case "sphere":
      return new SphereGeometry(0.5, ROUND_SEGMENTS, ROUND_SEGMENTS).scale(...piece.size);
    case "cylinder":
      return new CylinderGeometry(0.5, 0.5, 1, ROUND_SEGMENTS).scale(...piece.size);
    case "cone":
      return new ConeGeometry(0.5, 1, ROUND_SEGMENTS).scale(...piece.size);
    case "lathe":
      return new LatheGeometry(
        piece.points.map(([radius, height]) => new Vector2(radius, height)),
        ROUND_SEGMENTS,
      );
    case "extrude":
      return buildExtrudedPath(piece.path, piece.depth);
  }
}

function buildExtrudedPath(path: string, depth: number): BufferGeometry {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`;
  const outlines = new SVGLoader()
    .parse(markup)
    .paths.flatMap((parsed) => SVGLoader["createShapes"](parsed));
  const geometry = new ExtrudeGeometry(outlines, {
    depth,
    bevelEnabled: false,
    curveSegments: CURVE_SEGMENTS,
  });
  const half = SKETCH_VIEW_BOX_SIZE / 2;

  return geometry.translate(-half, -half, -depth / 2).rotateX(Math.PI);
}
