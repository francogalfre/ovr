import { describe, expect, test } from "bun:test";

import { BOX_OVERLAP_THRESHOLD } from "@evaluation/pointing/limits";
import {
  calculateBoxIntersectionOverUnion,
  calculateCallCostInDollars,
  calculateLatencyPercentiles,
  isPointWithinRadius,
  parseEvaluationAnswer,
  scoreEvaluationPrompt,
  scoreEvaluationResult,
} from "@evaluation/pointing/score";
import type {
  EvaluationAnswer,
  EvaluationCall,
  EvaluationPrompt,
  EvaluationResult,
  PointingCase,
} from "@evaluation/pointing/schema";

const CASES: PointingCase[] = [
  {
    photo: "bolt.jpg",
    label: "the short cam lock",
    point: [250, 500],
    radius: 40,
    box: [100, 300, 400, 700],
  },
  {
    photo: "bolt.jpg",
    label: "the allen key",
    point: [600, 700],
    radius: 30,
    box: [500, 600, 800, 900],
  },
];

const GOOD_ANSWER: EvaluationAnswer = [
  {
    label: "the short cam lock",
    point: [250, 520],
    box: [100, 300, 400, 700],
  },
  {
    label: "the allen key",
    point: [600, 800],
    box: [500, 600, 800, 900],
  },
];

function createCall(overrides: Partial<EvaluationCall>): EvaluationCall {
  return {
    photo: "bolt.jpg",
    labels: ["the short cam lock", "the allen key"],
    rawText: JSON.stringify(GOOD_ANSWER),
    latencyInMilliseconds: 120,
    promptTokenCount: 1000,
    candidatesTokenCount: 100,
    ...overrides,
  };
}

describe("scoreEvaluationPrompt", () => {
  test("scores point accuracy inside the radius and box overlap over 0.5", () => {
    const prompt: EvaluationPrompt = {
      variant: "direct",
      calls: [createCall({})],
    };

    const summary = scoreEvaluationPrompt("gemini-3.5-flash-lite", prompt, CASES);

    expect(summary.caseCount).toBe(2);
    expect(summary.pointHits).toBe(1);
    expect(summary.pointAccuracy).toBe(0.5);
    expect(summary.boxHits).toBe(2);
    expect(summary.boxAccuracy).toBe(1);
  });

  test("counts missing labels as misses", () => {
    const partialAnswer = [
      {
        label: "the short cam lock",
        point: [250, 520],
        box: [100, 300, 400, 700],
      },
    ];
    const prompt: EvaluationPrompt = {
      variant: "direct",
      calls: [createCall({ rawText: JSON.stringify(partialAnswer) })],
    };

    const summary = scoreEvaluationPrompt("gemini-3.5-flash-lite", prompt, CASES);

    expect(summary.pointHits).toBe(1);
    expect(summary.pointAccuracy).toBe(0.5);
    expect(summary.boxHits).toBe(1);
    expect(summary.boxAccuracy).toBe(0.5);
  });

  test("counts a malformed answer as misses", () => {
    const prompt: EvaluationPrompt = {
      variant: "direct",
      calls: [createCall({ rawText: "not json" })],
    };

    const summary = scoreEvaluationPrompt("gemini-3.5-flash-lite", prompt, CASES);

    expect(summary.pointAccuracy).toBe(0);
    expect(summary.boxAccuracy).toBe(0);
  });

  test("averages cost per call from token counts and model prices", () => {
    const prompt: EvaluationPrompt = {
      variant: "direct",
      calls: [createCall({})],
    };

    const summary = scoreEvaluationPrompt("gemini-3.5-flash-lite", prompt, CASES);

    expect(summary.averageCostPerCallInDollars).toBeCloseTo(0.00055, 10);
  });

  test("reports median and p95 latency", () => {
    const prompt: EvaluationPrompt = {
      variant: "direct",
      calls: [
        createCall({ latencyInMilliseconds: 100 }),
        createCall({ latencyInMilliseconds: 400 }),
        createCall({ latencyInMilliseconds: 200 }),
        createCall({ latencyInMilliseconds: 300 }),
      ],
    };

    const summary = scoreEvaluationPrompt("gemini-3.5-flash-lite", prompt, CASES);

    expect(summary.medianLatencyInMilliseconds).toBe(250);
    expect(summary.p95LatencyInMilliseconds).toBe(400);
  });
});

describe("scoreEvaluationResult", () => {
  test("scores each prompt variant in the result", () => {
    const result: EvaluationResult = {
      model: "gemini-3.5-flash-lite",
      date: "2026-12-18",
      prompts: [
        { variant: "direct", calls: [createCall({})] },
        { variant: "detailed", calls: [createCall({ rawText: "not json" })] },
      ],
    };

    const scores = scoreEvaluationResult(result, CASES);

    expect(scores.map((score) => score.variant)).toEqual(["direct", "detailed"]);
    expect(scores[0]?.summary.pointAccuracy).toBe(0.5);
    expect(scores[1]?.summary.pointAccuracy).toBe(0);
  });
});

describe("scoring measurements", () => {
  test("checks the point radius boundary", () => {
    expect(isPointWithinRadius([250, 540], [250, 500], 40)).toBe(true);
    expect(isPointWithinRadius([250, 541], [250, 500], 40)).toBe(false);
  });

  test("calculates box intersection over union", () => {
    expect(calculateBoxIntersectionOverUnion([100, 300, 400, 700], [100, 300, 400, 700])).toBe(1);
    expect(calculateBoxIntersectionOverUnion([0, 0, 10, 10], [0, 0, 10, 5])).toBeCloseTo(0.5);
    expect(
      calculateBoxIntersectionOverUnion([0, 0, 10, 10], [0, 0, 10, 5]) > BOX_OVERLAP_THRESHOLD,
    ).toBe(false);
  });

  test("calculates median and p95 latency", () => {
    const percentiles = calculateLatencyPercentiles([100, 200, 300, 400]);

    expect(percentiles.medianLatencyInMilliseconds).toBe(250);
    expect(percentiles.p95LatencyInMilliseconds).toBe(400);
  });

  test("calculates cost per call from token prices", () => {
    expect(calculateCallCostInDollars("gemini-3.5-flash-lite", 1_000_000, 1_000_000)).toBeCloseTo(
      2.8,
    );
    expect(calculateCallCostInDollars("gpt-6-luna", 1_000_000, 1_000_000)).toBeCloseTo(0.6);
  });

  test("parses a model answer and rejects malformed text", () => {
    expect(parseEvaluationAnswer(JSON.stringify(GOOD_ANSWER))).toEqual(GOOD_ANSWER);
    expect(parseEvaluationAnswer("not json")).toBeUndefined();
  });
});
