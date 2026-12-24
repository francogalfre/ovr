import { Matrix4, Vector3 } from "three";

import type { Axis, Copy } from "@ovr/contracts/object/copies";
import type { Piece } from "@ovr/contracts/object/scene";

import { RADIANS_PER_DEGREE } from "@ovr/drawing/solid/angles";
import { MAXIMUM_COPY_COUNT_PER_PIECE } from "@ovr/drawing/solid/limits";

const AXIS_VECTORS = {
  x: new Vector3(1, 0, 0),
  y: new Vector3(0, 1, 0),
  z: new Vector3(0, 0, 1),
} satisfies Record<Axis, Vector3>;

const MIRROR_SCALES = {
  x: new Vector3(-1, 1, 1),
  y: new Vector3(1, -1, 1),
  z: new Vector3(1, 1, -1),
} satisfies Record<Axis, Vector3>;

const CIRCLE_STARTS = {
  x: AXIS_VECTORS.y,
  y: AXIS_VECTORS.x,
  z: AXIS_VECTORS.y,
} satisfies Record<Axis, Vector3>;

export function listPieceMatrices(piece: Piece): Matrix4[] {
  const repeated = piece.copies.reduce(repeatOffsets, [new Matrix4()]);
  const placed = repeated.map((offset) => placeCopy(piece, offset));
  const mirrored = piece.copies.reduce(mirrorMatrices, placed);

  return mirrored.slice(0, MAXIMUM_COPY_COUNT_PER_PIECE);
}

function placeCopy(piece: Piece, offset: Matrix4): Matrix4 {
  const [x, y, z] = piece.rotation;
  const turn = new Matrix4()
    .makeRotationZ(z * RADIANS_PER_DEGREE)
    .multiply(new Matrix4().makeRotationY(y * RADIANS_PER_DEGREE))
    .multiply(new Matrix4().makeRotationX(x * RADIANS_PER_DEGREE));

  return new Matrix4()
    .makeTranslation(...piece.position)
    .multiply(offset)
    .multiply(turn);
}

function repeatOffsets(offsets: Matrix4[], copy: Copy): Matrix4[] {
  if (copy.kind === "mirror") {
    return offsets;
  }

  const steps = copy.kind === "grid" ? listGridSteps(copy) : listCircleSteps(copy);
  const repeated = steps.flatMap((step) =>
    offsets.map((offset) => new Matrix4().multiplyMatrices(step, offset)),
  );

  return repeated.slice(0, MAXIMUM_COPY_COUNT_PER_PIECE);
}

function listGridSteps({ count, step }: Extract<Copy, { kind: "grid" }>): Matrix4[] {
  const [columns, rows, layers] = count;
  const total = Math.min(columns * rows * layers, MAXIMUM_COPY_COUNT_PER_PIECE);

  return Array.from({ length: total }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns) % rows;
    const layer = Math.floor(index / (columns * rows));

    return new Matrix4().makeTranslation(
      (column - (columns - 1) / 2) * step[0],
      (row - (rows - 1) / 2) * step[1],
      (layer - (layers - 1) / 2) * step[2],
    );
  });
}

function listCircleSteps({ count, radius, axis }: Extract<Copy, { kind: "circle" }>): Matrix4[] {
  const [total] = count;
  const offset = CIRCLE_STARTS[axis].clone().multiplyScalar(radius);

  return Array.from({ length: total }, (_, index) =>
    new Matrix4()
      .makeRotationAxis(AXIS_VECTORS[axis], (index / total) * 2 * Math.PI)
      .multiply(new Matrix4().makeTranslation(offset)),
  );
}

function mirrorMatrices(matrices: Matrix4[], copy: Copy): Matrix4[] {
  if (copy.kind !== "mirror") {
    return matrices;
  }

  const mirror = new Matrix4().makeScale(...MIRROR_SCALES[copy.axis].toArray());
  const reflected = matrices.map((matrix) => new Matrix4().multiplyMatrices(mirror, matrix));

  return [...matrices, ...reflected];
}
