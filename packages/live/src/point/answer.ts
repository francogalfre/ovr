import {
  CONFIDENCE_MAXIMUM,
  CONFIDENCE_MINIMUM,
  COORDINATE_MAXIMUM,
  COORDINATE_MINIMUM,
} from "@ovr/contracts/point/limits";
import { findRequestedLabel } from "@ovr/live/point/label";
import { keepUsableOutline } from "@ovr/live/point/outline";
import { ModelAnswerSchema } from "@ovr/contracts/point/schema";
import type {
  Box,
  Coordinates,
  ModelAnswer,
  ModelFound,
  PointFound,
  PointResponse,
} from "@ovr/contracts/point/schema";

export function parseModelAnswer(answerText: string): PointResponse {
  let parsedAnswer: ModelAnswer;

  try {
    parsedAnswer = ModelAnswerSchema.parse(JSON.parse(answerText));
  } catch {
    throw new Error("Pointing answer is malformed");
  }

  const found = parsedAnswer.found
    .map(createPointFound)
    .filter((pointFound) => pointFound.label.length > 0);

  return { found };
}

export function keepRequestedLabels(response: PointResponse, labels: string[]): PointResponse {
  const found = response.found.flatMap((pointFound) => {
    const requestedLabel = findRequestedLabel(pointFound.label, labels);

    if (requestedLabel === null) {
      return [];
    }

    return [{ ...pointFound, label: requestedLabel }];
  });

  return { found };
}

function createPointFound(modelFound: ModelFound): PointFound {
  const label = modelFound.label.trim();
  const point = clampPoint(modelFound.point);
  const confidence = clampConfidence(modelFound.confidence);

  const boxed =
    modelFound.box === undefined
      ? { label, point, confidence }
      : { label, point, box: clampBox(modelFound.box), confidence };
  const outline = keepUsableOutline((modelFound["outline"] ?? []).map(clampPoint), point);

  return outline === null ? boxed : { ...boxed, outline };
}

function clampCoordinate(coordinate: number): number {
  return Math.min(COORDINATE_MAXIMUM, Math.max(COORDINATE_MINIMUM, coordinate));
}

function clampPoint([y, x]: Coordinates): Coordinates {
  return [clampCoordinate(y), clampCoordinate(x)];
}

function clampBox([minimumY, minimumX, maximumY, maximumX]: Box): Box {
  return [
    clampCoordinate(minimumY),
    clampCoordinate(minimumX),
    clampCoordinate(maximumY),
    clampCoordinate(maximumX),
  ];
}

function clampConfidence(confidence: number): number {
  return Math.min(CONFIDENCE_MAXIMUM, Math.max(CONFIDENCE_MINIMUM, confidence));
}
