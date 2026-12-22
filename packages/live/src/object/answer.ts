import { MAXIMUM_PIECE_COUNT } from "@ovr/contracts/object/scene";
import type { Piece, SceneAnswer } from "@ovr/contracts/object/scene";
import { ModelSceneSchema } from "@ovr/live/object/schema";
import type { AnsweredObject } from "@ovr/live/object/schema";

export function parseSceneAnswer(answerText: string, objectCount: number): SceneAnswer {
  const answered = readAnsweredObjects(answerText);
  const objects = Array.from({ length: objectCount }, (_, index) => selectPieces(answered, index));

  if (objects.every((pieces) => pieces.length === 0)) {
    throw new Error("Scene answer has no usable pieces");
  }

  return { objects };
}

function readAnsweredObjects(answerText: string): (AnsweredObject | null)[] {
  try {
    return ModelSceneSchema.parse(JSON.parse(answerText)).objects;
  } catch (error) {
    throw new Error("Scene answer is malformed", { cause: error });
  }
}

function selectPieces(answered: (AnsweredObject | null)[], index: number): Piece[] {
  const object = answered.find(
    (candidate, position) => candidate !== null && (candidate.index ?? position) === index,
  );
  const pieces = object?.pieces.filter((piece) => piece !== null) ?? [];

  return pieces.slice(0, MAXIMUM_PIECE_COUNT);
}
