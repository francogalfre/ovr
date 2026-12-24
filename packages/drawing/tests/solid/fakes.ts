import type { Piece } from "@ovr/contracts/object/scene";

export const BOX_PIECE: Extract<Piece, { solid: "box" }> = {
  solid: "box",
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  size: [10, 10, 10],
  color: "gray",
  material: "plastic",
  copies: [],
};
