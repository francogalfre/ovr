import { z } from "zod";

export const OpenAISessionResponseSchema = z.object({
  session: z.object({ id: z.string().min(1).optional() }).optional(),
  transport: z.object({ sdp: z.string().min(1) }),
});

export type OpenAISessionResponse = z.infer<typeof OpenAISessionResponseSchema>;

export const OpenAIEventSchema = z
  .object({
    type: z.string(),
    event: z.record(z.string(), z.json()).optional(),
    data: z.record(z.string(), z.json()).optional(),
  })
  .passthrough();

export type OpenAIEvent = z.infer<typeof OpenAIEventSchema>;
