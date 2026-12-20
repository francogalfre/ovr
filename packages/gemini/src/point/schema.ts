import { z } from "zod";

import type { Logger } from "@ovr/observability/schema";

import type { PointFetcher } from "@ovr/contracts/point/schema";

export type GeminiRequest = {
  fetch: PointFetcher;
  apiKey: string;
  model: string;
  image: string;
  prompt: string;
  labels?: readonly string[] | undefined;
  logger?: Logger | undefined;
  parentSpanId?: string | null | undefined;
};

const GeminiPartSchema = z.object({
  text: z.string().optional(),
});

const GeminiCandidateSchema = z.object({
  content: z
    .object({
      parts: z.array(GeminiPartSchema),
    })
    .optional(),
});

export const GeminiEnvelopeSchema = z.object({
  candidates: z.array(GeminiCandidateSchema).min(1),
});

export type GeminiEnvelope = z.infer<typeof GeminiEnvelopeSchema>;
