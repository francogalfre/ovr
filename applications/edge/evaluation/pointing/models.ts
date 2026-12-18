import type { EvaluationModelId } from "@evaluation/pointing/schema";

export const GEMINI_MODEL_IDS: readonly EvaluationModelId[] = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-robotics-er-2-preview",
];

export const DEFAULT_EVALUATION_MODEL_ID: EvaluationModelId = "gemini-3.5-flash-lite";
