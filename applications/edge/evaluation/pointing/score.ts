import { BOX_OVERLAP_THRESHOLD, MAXIMUM_COORDINATE } from "@evaluation/pointing/limits";
import { MODEL_PRICES_PER_MILLION_TOKENS } from "@evaluation/pointing/prices";
import { EvaluationAnswerSchema } from "@evaluation/pointing/schema";
import type {
  CaseScore,
  EvaluationAnswer,
  EvaluationAnswerItem,
  EvaluationBox,
  EvaluationCall,
  EvaluationModelId,
  EvaluationPoint,
  EvaluationPrompt,
  EvaluationResult,
  LatencyPercentiles,
  PointingBox,
  PointingCase,
  PointingPoint,
  PreparedEvaluationCall,
  PromptScore,
  ScoreSummary,
} from "@evaluation/pointing/schema";

const PERCENTILE_95 = 0.95;

const TOKENS_PER_MILLION = 1_000_000;

export function calculateBoxIntersectionOverUnion(
  firstBox: EvaluationBox,
  secondBox: EvaluationBox,
): number {
  const [firstMinimumY, firstMinimumX, firstMaximumY, firstMaximumX] = firstBox;
  const [secondMinimumY, secondMinimumX, secondMaximumY, secondMaximumX] = secondBox;

  const intersectionMinimumY = Math.max(firstMinimumY, secondMinimumY);
  const intersectionMinimumX = Math.max(firstMinimumX, secondMinimumX);
  const intersectionMaximumY = Math.min(firstMaximumY, secondMaximumY);
  const intersectionMaximumX = Math.min(firstMaximumX, secondMaximumX);

  const intersectionArea =
    Math.max(0, intersectionMaximumY - intersectionMinimumY) *
    Math.max(0, intersectionMaximumX - intersectionMinimumX);
  const unionArea = calculateBoxArea(firstBox) + calculateBoxArea(secondBox) - intersectionArea;

  if (unionArea <= 0) {
    return 0;
  }

  return intersectionArea / unionArea;
}

export function isPointWithinRadius(
  answerPoint: EvaluationPoint,
  casePoint: PointingPoint,
  radius: number,
): boolean {
  const [answerY, answerX] = answerPoint;
  const [caseY, caseX] = casePoint;

  return Math.hypot(answerY - caseY, answerX - caseX) <= radius;
}

export function calculateLatencyPercentiles(latenciesInMilliseconds: number[]): LatencyPercentiles {
  return {
    medianLatencyInMilliseconds: calculateMedian(latenciesInMilliseconds),
    p95LatencyInMilliseconds: calculateP95(latenciesInMilliseconds),
  };
}

export function calculateCallCostInDollars(
  model: EvaluationModelId,
  promptTokenCount: number,
  candidatesTokenCount: number,
): number {
  const price = MODEL_PRICES_PER_MILLION_TOKENS[model];

  return (
    (promptTokenCount * price.inputInDollars + candidatesTokenCount * price.outputInDollars) /
    TOKENS_PER_MILLION
  );
}

export function parseEvaluationAnswer(rawText: string): EvaluationAnswer | undefined {
  try {
    return EvaluationAnswerSchema.parse(JSON.parse(rawText));
  } catch {
    return undefined;
  }
}

export function scoreEvaluationPrompt(
  model: EvaluationModelId,
  promptResult: EvaluationPrompt,
  cases: PointingCase[],
): ScoreSummary {
  const preparedCalls = promptResult.calls.map(prepareCall);
  const caseResults = cases.map((pointingCase) => scoreCase(pointingCase, preparedCalls));
  const pointHits = caseResults.filter((caseResult) => caseResult.isPointHit).length;
  const boxHits = caseResults.filter((caseResult) => caseResult.isBoxHit).length;
  const latencies = promptResult.calls.map((call) => call.latencyInMilliseconds);
  const percentiles = calculateLatencyPercentiles(latencies);
  const totalCost = promptResult.calls.reduce(
    (sum, call) =>
      sum + calculateCallCostInDollars(model, call.promptTokenCount, call.candidatesTokenCount),
    0,
  );
  const averageCostPerCallInDollars =
    promptResult.calls.length === 0 ? 0 : totalCost / promptResult.calls.length;

  return {
    caseCount: cases.length,
    pointHits,
    pointAccuracy: cases.length === 0 ? 0 : pointHits / cases.length,
    boxHits,
    boxAccuracy: cases.length === 0 ? 0 : boxHits / cases.length,
    medianLatencyInMilliseconds: percentiles.medianLatencyInMilliseconds,
    p95LatencyInMilliseconds: percentiles.p95LatencyInMilliseconds,
    averageCostPerCallInDollars,
  };
}

export function scoreEvaluationResult(
  result: EvaluationResult,
  cases: PointingCase[],
): PromptScore[] {
  return result.prompts.map((promptResult) => ({
    variant: promptResult.variant,
    summary: scoreEvaluationPrompt(result.model, promptResult, cases),
  }));
}

function calculateBoxArea(box: EvaluationBox): number {
  const [minimumY, minimumX, maximumY, maximumX] = box;

  return Math.max(0, maximumY - minimumY) * Math.max(0, maximumX - minimumX);
}

function calculateMedian(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  const sortedValues = values.toSorted((first, second) => first - second);
  const lower = sortedValues[Math.floor((sortedValues.length - 1) / 2)] ?? 0;
  const upper = sortedValues[Math.floor(sortedValues.length / 2)] ?? 0;

  return (lower + upper) / 2;
}

function calculateP95(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  const sortedValues = values.toSorted((first, second) => first - second);
  const rank = Math.ceil(PERCENTILE_95 * sortedValues.length) - 1;
  const index = Math.min(sortedValues.length - 1, Math.max(0, rank));

  return sortedValues[index] ?? 0;
}

function prepareCall(call: EvaluationCall): PreparedEvaluationCall {
  return { call, answer: parseEvaluationAnswer(call.rawText) };
}

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase();
}

function findMatchingCall(
  pointingCase: PointingCase,
  preparedCalls: PreparedEvaluationCall[],
): PreparedEvaluationCall | undefined {
  const normalizedLabel = normalizeLabel(pointingCase.label);

  return preparedCalls.find(
    (preparedCall) =>
      preparedCall.call.photo === pointingCase.photo &&
      preparedCall.call.labels.some((label) => normalizeLabel(label) === normalizedLabel),
  );
}

function findMatchingAnswer(
  pointingCase: PointingCase,
  preparedCall: PreparedEvaluationCall | undefined,
): EvaluationAnswerItem | undefined {
  if (preparedCall?.answer === undefined) {
    return undefined;
  }

  const normalizedLabel = normalizeLabel(pointingCase.label);

  return preparedCall.answer.find((answer) => normalizeLabel(answer.label) === normalizedLabel);
}

function clampCoordinate(coordinate: number): number {
  return Math.min(MAXIMUM_COORDINATE, Math.max(0, coordinate));
}

function clampPoint([y, x]: EvaluationPoint): PointingPoint {
  return [clampCoordinate(y), clampCoordinate(x)];
}

function clampBox([minimumY, minimumX, maximumY, maximumX]: EvaluationBox): PointingBox {
  return [
    clampCoordinate(minimumY),
    clampCoordinate(minimumX),
    clampCoordinate(maximumY),
    clampCoordinate(maximumX),
  ];
}

function scoreCase(pointingCase: PointingCase, preparedCalls: PreparedEvaluationCall[]): CaseScore {
  const preparedCall = findMatchingCall(pointingCase, preparedCalls);
  const answer = findMatchingAnswer(pointingCase, preparedCall);

  if (answer === undefined) {
    return { isPointHit: false, isBoxHit: false };
  }

  const isPointHit = isPointWithinRadius(
    clampPoint(answer.point),
    pointingCase.point,
    pointingCase.radius,
  );
  const isBoxHit =
    answer.box !== undefined &&
    calculateBoxIntersectionOverUnion(clampBox(answer.box), pointingCase.box) >
      BOX_OVERLAP_THRESHOLD;

  return { isPointHit, isBoxHit };
}
