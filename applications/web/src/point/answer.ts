import {
  CONFIDENCE_MAXIMUM,
  CONFIDENCE_MINIMUM,
  COORDINATE_MAXIMUM,
  COORDINATE_MINIMUM,
} from "@/point/limits";
import { ModelAnswerSchema } from "@/point/schema";
import type {
  Box,
  Coordinates,
  ModelAnswer,
  ModelFound,
  PointFound,
  PointResponse,
} from "@/point/schema";

export function parseModelAnswer(answerText: string): PointResponse {
  let parsedAnswer: ModelAnswer;

  try {
    parsedAnswer = ModelAnswerSchema.parse(JSON.parse(answerText));
  } catch {
    throw new Error("Gemini pointing answer is malformed");
  }

  const found = parsedAnswer.found
    .map(createPointFound)
    .filter((pointFound) => pointFound.label.length > 0);

  return { found };
}

export function keepRequestedLabels(response: PointResponse, labels: string[]): PointResponse {
  const requestedLabels = new Map(labels.map((label) => [normalizeLabel(label), label.trim()]));

  const found = response.found.flatMap((pointFound) => {
    const requestedLabel = requestedLabels.get(normalizeLabel(pointFound.label));

    if (requestedLabel === undefined) {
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

  if (modelFound.box === undefined) {
    return { label, point, confidence };
  }

  return { label, point, box: clampBox(modelFound.box), confidence };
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

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase();
}
