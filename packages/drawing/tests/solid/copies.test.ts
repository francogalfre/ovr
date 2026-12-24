import { describe, expect, test } from "bun:test";

import { Vector3 } from "three";

import type { Piece } from "@ovr/contracts/object/scene";

import { listPieceMatrices } from "@ovr/drawing/solid/copies";
import { MAXIMUM_COPY_COUNT_PER_PIECE } from "@ovr/drawing/solid/limits";

import { BOX_PIECE } from "@ovr/drawing/tests/solid/fakes";

function listPositions(piece: Piece): number[][] {
  return listPieceMatrices(piece).map((matrix) =>
    new Vector3()
      .setFromMatrixPosition(matrix)
      .toArray()
      .map((coordinate) => Math.round(coordinate) + 0),
  );
}

describe("listPieceMatrices", () => {
  test("places one piece where it says", () => {
    expect(listPositions({ ...BOX_PIECE, position: [1, 2, 3] })).toEqual([[1, 2, 3]]);
  });

  test("centers a grid on the position", () => {
    const piece: Piece = {
      ...BOX_PIECE,
      copies: [{ kind: "grid", count: [3, 1, 1], step: [10, 0, 0] }],
    };

    expect(listPositions(piece)).toEqual([
      [-10, 0, 0],
      [0, 0, 0],
      [10, 0, 0],
    ]);
  });

  test("goes around a circle starting up", () => {
    const piece: Piece = {
      ...BOX_PIECE,
      position: [0, 5, 0],
      copies: [{ kind: "circle", count: [4], radius: 10, axis: "z" }],
    };

    expect(listPositions(piece)).toEqual([
      [0, 15, 0],
      [-10, 5, 0],
      [0, -5, 0],
      [10, 5, 0],
    ]);
  });

  test("applies the mirrors after placing", () => {
    const piece: Piece = {
      ...BOX_PIECE,
      position: [10, 0, 5],
      copies: [
        { kind: "mirror", axis: "x" },
        { kind: "mirror", axis: "z" },
      ],
    };

    expect(listPositions(piece)).toEqual([
      [10, 0, 5],
      [-10, 0, 5],
      [10, 0, -5],
      [-10, 0, -5],
    ]);
  });

  test("caps the copies of one piece", () => {
    const piece: Piece = {
      ...BOX_PIECE,
      copies: [{ kind: "grid", count: [24, 24, 24], step: [1, 1, 1] }],
    };

    expect(listPieceMatrices(piece)).toHaveLength(MAXIMUM_COPY_COUNT_PER_PIECE);
  });
});
