import { describe, expect, test } from "bun:test";

import { MINIMUM_MODEL_PROBABILITY, MODEL_PRIOR_WEIGHT } from "@ovr/vision/contour/limits";
import { resizeProbability, weighModel } from "@ovr/vision/contour/prior";
import type { Probability } from "@ovr/vision/contour/schema";

describe("model prior", () => {
  test("weighs nothing without a model", () => {
    expect(weighModel(null, 0)).toBe(0);
  });

  test("turns probable foreground into a positive cost and background into a negative one", () => {
    const prior: Probability = {
      width: 3,
      height: 1,
      values: Float32Array.from([0, 0.5, 1]),
    };

    expect(weighModel(prior, 2)).toBeGreaterThan(0);
    expect(weighModel(prior, 1)).toBe(0);
    expect(weighModel(prior, 0)).toBeLessThan(0);
  });

  test("clamps extreme probabilities", () => {
    const prior: Probability = {
      width: 3,
      height: 1,
      values: Float32Array.from([-2, 0.5, 3]),
    };
    const expectedLow =
      MODEL_PRIOR_WEIGHT * Math.log(MINIMUM_MODEL_PROBABILITY / (1 - MINIMUM_MODEL_PROBABILITY));

    expect(weighModel(prior, 0)).toBeCloseTo(expectedLow, 5);
    expect(weighModel(prior, 2)).toBeCloseTo(-expectedLow, 5);
  });

  test("resamples a mask to another size with bilinear blending", () => {
    const probability: Probability = {
      width: 2,
      height: 1,
      values: Float32Array.from([0, 1]),
    };
    const resized = resizeProbability(probability, 4, 1);

    expect(resized.width).toBe(4);
    expect(resized.height).toBe(1);
    expect(Array.from(resized.values)).toEqual([
      expect.closeTo(0, 5),
      expect.closeTo(0.25, 5),
      expect.closeTo(0.75, 5),
      expect.closeTo(1, 5),
    ]);
  });
});
