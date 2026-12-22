import { z } from "zod";

import type { JsonObject } from "@ovr/contracts/live/contract";
import type { Logger } from "@ovr/observability/schema";

export const OpenAISessionResponseSchema = z.object({
  session: z.object({ id: z.string().min(1).optional() }).optional(),
  transport: z.object({ sdp: z.string().min(1) }),
});

export type OpenAISessionRequest = {
  fetch: typeof fetch;
  apiKey: string;
  offerSdp: string;
  signal: AbortSignal;
  configuration: JsonObject;
  logger: Logger;
};

const OpenAIOutputContentSchema = z.object({ text: z.string().optional() });

const OpenAIOutputItemSchema = z.object({
  content: z.array(OpenAIOutputContentSchema).optional(),
});

export const OpenAIAnswerResponseSchema = z.object({
  output: z.array(OpenAIOutputItemSchema),
});
