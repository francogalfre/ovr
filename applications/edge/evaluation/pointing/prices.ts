import type { EvaluationModelId, ModelPrice } from "@evaluation/pointing/schema";

export const MODEL_PRICES_PER_MILLION_TOKENS = {
  "gemini-3.5-flash-lite": { inputInDollars: 0.3, outputInDollars: 2.5 },
  "gemini-3.1-flash-lite": { inputInDollars: 0.25, outputInDollars: 1.5 },
  "gemini-robotics-er-2-preview": { inputInDollars: 1, outputInDollars: 5 },
  "gpt-6-luna": { inputInDollars: 0.1, outputInDollars: 0.5 },
} as const satisfies Record<EvaluationModelId, ModelPrice>;
