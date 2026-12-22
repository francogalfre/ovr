import { z } from "zod";

import type { JsonObject } from "@ovr/contracts/live/contract";

export const InteractionResponseSchema = z.object({ id: z.string().min(1) });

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

export type InteractionPost = {
  apiKey: string;
  body: JsonObject;
  requestFetch: typeof fetch;
  signal: AbortSignal;
};
