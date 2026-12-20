import { z } from "zod";

import type { Logger } from "@ovr/observability/schema";

import type { PointFetcher } from "@ovr/contracts/point/schema";

export type OpenAIRequest = {
  fetch: PointFetcher;
  apiKey: string;
  model: string;
  image: string;
  prompt: string;
  labels?: readonly string[] | undefined;
  logger?: Logger | undefined;
  parentSpanId?: string | null | undefined;
};

const OpenAIOutputContentSchema = z.object({
  type: z.string().optional(),
  text: z.string().optional(),
});

const OpenAIOutputItemSchema = z.object({
  type: z.string().optional(),
  content: z.array(OpenAIOutputContentSchema).optional(),
});

export const OpenAIResponseSchema = z.object({
  output: z.array(OpenAIOutputItemSchema),
});

export type OpenAIResponse = z.infer<typeof OpenAIResponseSchema>;
