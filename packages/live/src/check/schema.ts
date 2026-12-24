import { z } from "zod";

import type { AnswerFetcher, AnswerQuality } from "@ovr/contracts/answer/schema";
import type { GuideStepError } from "@ovr/contracts/guide/schema";
import { COORDINATE_MAXIMUM, COORDINATE_MINIMUM } from "@ovr/contracts/point/limits";
import type { Box, Coordinates } from "@ovr/contracts/point/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";
import type { PointingRace } from "@ovr/live/point/schema";
import {
  MAXIMUM_CHECK_EXPLANATION_LENGTH,
  MAXIMUM_CHECK_LABEL_LENGTH,
} from "@ovr/live/check/limits";

export const CHECK_DECISIONS = ["pass", "fail", "uncertain"] as const;

const coordinateSchema = z.number().min(COORDINATE_MINIMUM).max(COORDINATE_MAXIMUM);

function createLineSchema(maximumLength: number) {
  return z
    .string()
    .transform((text) => text.replaceAll(/\s+/gu, " ").trim().slice(0, maximumLength))
    .catch("");
}

export const ModelCheckSchema = z.object({
  decision: z.enum(CHECK_DECISIONS),
  confidence: z.number().min(0).max(1),
  errorId: z.string().catch(""),
  explanation: createLineSchema(MAXIMUM_CHECK_EXPLANATION_LENGTH),
  label: createLineSchema(MAXIMUM_CHECK_LABEL_LENGTH),
  point: z.tuple([coordinateSchema, coordinateSchema]).optional().catch(undefined),
  box: z
    .tuple([coordinateSchema, coordinateSchema, coordinateSchema, coordinateSchema])
    .refine(([top, left, bottom, right]) => top < bottom && left < right)
    .optional()
    .catch(undefined),
});

export type ModelCheck = z.infer<typeof ModelCheckSchema>;

export type ProblemRegion = { kind: "box"; box: Box } | { kind: "point"; point: Coordinates };

export type StepCheck =
  | { decision: "pass"; explanation: string }
  | {
      decision: "fail";
      explanation: string;
      label: string;
      errorId: string | null;
      region: ProblemRegion | null;
    }
  | { decision: "uncertain"; explanation: string; reason: string };

export type StepCheckInput = {
  provider: Provider;
  apiKey: string;
  image: string;
  say: string;
  success: string;
  errors: readonly GuideStepError[];
};

export type StepCheckRequest = StepCheckInput & {
  fetch: AnswerFetcher;
  timeoutInMilliseconds?: number | undefined;
  logger?: Logger | undefined;
  race?: PointingRace | undefined;
};

export type CheckedAnswer = {
  check: StepCheck;
  model?: string;
  hasStartedSecondModel?: boolean;
  seconds?: number;
};

export type CheckAsked = {
  quality: AnswerQuality;
  signal: AbortSignal | undefined;
  timeoutInMilliseconds: number;
  logger: Logger;
  parentSpanId: string | null;
};
