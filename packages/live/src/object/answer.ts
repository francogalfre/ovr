import { MAXIMUM_PIECE_COUNT } from "@ovr/contracts/object/limits";
import type { Piece } from "@ovr/contracts/object/scene";
import { ModelSceneSchema } from "@ovr/live/object/schema";

export function parseSceneAnswer(answerText: string): Piece[] {
  const answered = readAnsweredPieces(answerText);
  const pieces = answered.filter((piece) => piece !== null).slice(0, MAXIMUM_PIECE_COUNT);

  if (pieces.length === 0) {
    throw new Error("Scene answer has no usable pieces");
  }

  return pieces;
}

function readAnsweredPieces(answerText: string): (Piece | null)[] {
  try {
    return ModelSceneSchema.parse(JSON.parse(answerText)).pieces;
  } catch (error) {
    throw new Error("Scene answer is malformed", { cause: error });
  }
}
