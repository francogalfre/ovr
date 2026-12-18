import { z } from "zod";

const MAXIMUM_SAY_WORDS = 8;

function countWords(say: string): number {
  return say.trim().split(/\s+/).length;
}

const SaySchema = z
  .string()
  .trim()
  .min(1)
  .refine((say) => countWords(say) <= MAXIMUM_SAY_WORDS, {
    message: `Say at most ${MAXIMUM_SAY_WORDS} words`,
  });

export const GuidePartSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  count: z.number().int().positive(),
});

export const GuideStepErrorSchema = z.object({
  id: z.string().min(1),
  looksLike: z.string().min(1),
  say: SaySchema,
});

export const GuideStepSchema = z.object({
  id: z.string().min(1),
  say: SaySchema,
  parts: z.array(z.string().min(1)),
  success: z.string().min(1),
  errors: z.array(GuideStepErrorSchema),
});

export const GuideSchema = z.object({
  id: z.string().min(1),
  version: z.number().int().positive(),
  title: z.string().min(1),
  language: z.string().min(1),
  parts: z.array(GuidePartSchema).min(1),
  steps: z.array(GuideStepSchema).min(1),
});

export type GuidePart = z.infer<typeof GuidePartSchema>;

export type GuideStepError = z.infer<typeof GuideStepErrorSchema>;

export type GuideStep = z.infer<typeof GuideStepSchema>;

export type Guide = z.infer<typeof GuideSchema>;
