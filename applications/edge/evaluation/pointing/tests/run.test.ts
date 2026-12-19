import { describe, expect, test } from "bun:test";

import { buildEvaluationPrompt, PROMPT_VARIANTS } from "@evaluation/pointing/prompt";
import {
  buildResultFileName,
  groupLabelsByPhoto,
  parseEvaluationArguments,
} from "@evaluation/pointing/run";
import type { PointingCase } from "@evaluation/pointing/schema";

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
  {
    photo: "shelf.jpg",
    label: "the shelf",
    point: [300, 400],
    radius: 50,
    box: [200, 300, 400, 500],
  },
];

describe("parseEvaluationArguments", () => {
  test("reads the model and prompt flags", () => {
    const options = parseEvaluationArguments([
      "--model",
      "gemini-3.1-flash-lite",
      "--prompt",
      "detailed",
    ]);

    expect(options).toEqual({
      model: "gemini-3.1-flash-lite",
      promptVariants: ["detailed"],
    });
  });

  test("defaults to the default model and every prompt variant", () => {
    const options = parseEvaluationArguments([]);

    expect(options.model).toBe("gemini-3.5-flash-lite");
    expect(options.promptVariants).toEqual([...PROMPT_VARIANTS]);
  });

  test("rejects a model that needs a different key", () => {
    expect(() => parseEvaluationArguments(["--model", "gpt-6-luna"])).toThrow(
      "Only Gemini models run with GEMINI_API_KEY",
    );
  });

  test("rejects unknown models and prompts", () => {
    expect(() => parseEvaluationArguments(["--model", "unknown"])).toThrow("Provide a known model");
    expect(() => parseEvaluationArguments(["--prompt", "unknown"])).toThrow(
      "Provide a known prompt",
    );
  });
});

describe("buildResultFileName", () => {
  test("names the result file by model and date", () => {
    expect(buildResultFileName("gemini-3.5-flash-lite", "2026-12-18")).toBe(
      "gemini-3.5-flash-lite-2026-12-18.json",
    );
  });
});

describe("groupLabelsByPhoto", () => {
  test("groups labels by photo and removes duplicates", () => {
    const duplicateCase: PointingCase = {
      photo: "bolt.jpg",
      label: "the short cam lock",
      point: [250, 500],
      radius: 40,
      box: [100, 300, 400, 700],
    };
    const grouped = groupLabelsByPhoto([...CASES, duplicateCase]);

    expect(grouped).toEqual([
      { photo: "bolt.jpg", labels: ["the short cam lock", "the allen key"] },
      { photo: "shelf.jpg", labels: ["the shelf"] },
    ]);
  });
});

describe("prompt variants", () => {
  test("provides at least two prompt variants", () => {
    expect(PROMPT_VARIANTS.length).toBeGreaterThanOrEqual(2);
  });

  test("builds different prompts that include the requested label", () => {
    const directPrompt = buildEvaluationPrompt("direct", ["the short cam lock"]);
    const detailedPrompt = buildEvaluationPrompt("detailed", ["the short cam lock"]);

    expect(directPrompt).toContain("the short cam lock");
    expect(detailedPrompt).toContain("the short cam lock");
    expect(directPrompt).not.toBe(detailedPrompt);
  });
});
