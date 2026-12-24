import { ExtrudeGeometry } from "three";
import type { BufferGeometry } from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";

import { SKETCH_VIEW_BOX_SIZE } from "@ovr/contracts/sketch/schema";

const CURVE_SEGMENTS = 8;

const BEVEL_SEGMENTS = 2;

const BEVEL_LIMIT_RATIO = 0.4;

const SMALLEST_DEPTH = 0.1;

export function buildExtrudedPath(path: string, size: readonly number[]): BufferGeometry {
  const [width = 1, height = 1, depth = 1, bevel = 0] = size;
  const outlines = new SVGLoader()
    .parse(buildMarkup(path, width, height))
    .paths.flatMap((parsed) => parsed["toShapes"]());
  const rounding = Math.min(Math.max(bevel, 0), Math.min(width, height, depth) * BEVEL_LIMIT_RATIO);
  const straight = Math.max(depth - 2 * rounding, SMALLEST_DEPTH);

  return new ExtrudeGeometry(outlines, {
    depth: straight,
    bevelEnabled: rounding > 0,
    bevelSize: rounding,
    bevelOffset: -rounding,
    bevelThickness: rounding,
    bevelSegments: BEVEL_SEGMENTS,
    curveSegments: CURVE_SEGMENTS,
  }).translate(0, 0, -straight / 2);
}

function buildMarkup(path: string, width: number, height: number): string {
  const scaleX = width / SKETCH_VIEW_BOX_SIZE;
  const scaleY = height / SKETCH_VIEW_BOX_SIZE;
  const matrix = `matrix(${scaleX} 0 0 ${-scaleY} ${-width / 2} ${height / 2})`;

  return `<svg xmlns="http://www.w3.org/2000/svg"><path transform="${matrix}" d="${path}"/></svg>`;
}
