import { z } from "zod";

import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import {
  MAXIMUM_TASK_SUCCESS_LENGTH,
  MAXIMUM_TASK_TITLE_LENGTH,
} from "@ovr/contracts/guide/limits";
import type { Guide } from "@ovr/contracts/guide/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import { MAXIMUM_EMOJI_LENGTH } from "@ovr/contracts/sketch/schema";
import type { Logger } from "@ovr/observability/schema";

export const PHOTO_KINDS = ["manual", "recipe", "things", "other"] as const;

export const PHOTO_PROBLEMS = ["none", "far", "dark", "blurred", "angled", "glare", "cut"] as const;

export const PHOTO_CONFIDENCES = ["high", "low"] as const;

const lineSchema = z.string().transform((text) => text.replaceAll(/\s+/gu, " ").trim());

const confidenceSchema = z.enum(PHOTO_CONFIDENCES).catch("low");

const itemSchema = z.object({
  name: lineSchema.pipe(z.string().min(1)),
  count: z.number().int().positive().catch(1),
  emoji: lineSchema.pipe(z.string().max(MAXIMUM_EMOJI_LENGTH)).catch(""),
  confidence: confidenceSchema,
});

const stepSchema = z.object({
  say: lineSchema.pipe(z.string().min(1)),
  success: lineSchema.transform((text) => text.slice(0, MAXIMUM_TASK_SUCCESS_LENGTH)).catch(""),
  items: z.array(z.number().int()).catch([]),
  confidence: confidenceSchema,
});

export const ModelPhotoSchema = z.object({
  kind: z.enum(PHOTO_KINDS),
  problem: z.enum(PHOTO_PROBLEMS).catch("none"),
  title: lineSchema.transform((text) => text.slice(0, MAXIMUM_TASK_TITLE_LENGTH)).catch(""),
  grouped: z.boolean().catch(false),
  items: z.array(itemSchema),
  steps: z.array(stepSchema),
});

export type ModelPhoto = z.infer<typeof ModelPhotoSchema>;

export type ModelPhotoItem = ModelPhoto["items"][number];

export type ModelPhotoStep = ModelPhoto["steps"][number];

export type PhotoKind = Exclude<ModelPhoto["kind"], "other">;

export type PhotoRefusal = {
  outcome: "refused";
  reason: string;
  advice: string;
};

export type PhotoReading =
  | { outcome: "guide"; kind: PhotoKind; isGrouped: boolean; guide: Guide }
  | PhotoRefusal;

export type PhotoInput = {
  provider: Provider;
  apiKey: string;
  image: string;
  language: string;
  goal?: string | undefined;
};

export type PhotoRequest = PhotoInput & {
  fetch: AnswerFetcher;
  timeoutInMilliseconds?: number | undefined;
  logger?: Logger | undefined;
};

export type PhotoAttempt = {
  request: PhotoRequest;
  logger: Logger;
  parentSpanId: string | null;
};

export type PhotoAttemptSettings = {
  quality: "fast" | "detailed";
  timeoutInMilliseconds: number;
};
