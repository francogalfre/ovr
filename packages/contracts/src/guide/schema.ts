import { z } from "zod";

import { MAXIMUM_SAY_WORDS, MAXIMUM_STEP_THING_COUNT } from "@ovr/contracts/guide/limits";
import { FigureSchema } from "@ovr/contracts/overlay/figures";
import { MAXIMUM_FIGURE_COUNT } from "@ovr/contracts/overlay/limits";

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

const ConfidenceSchema = z.literal("low").optional();

export const GuideCategorySchema = z.enum(["assembly", "recipe", "find", "draw", "general"]);

export const GuidePartSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  count: z.number().int().positive(),
  emoji: z.string().min(1).optional(),
  confidence: ConfidenceSchema,
});

export const GuideStepErrorSchema = z.object({
  id: z.string().min(1),
  looksLike: z.string().min(1),
  say: SaySchema,
});

export const GuideDrawingSchema = z.object({
  ["shapes"]: z.array(FigureSchema).min(1).max(MAXIMUM_FIGURE_COUNT),
  anchorLifetimeInSeconds: z.number().positive().optional(),
});

export const GuideStepSchema = z.object({
  id: z.string().min(1),
  say: SaySchema,
  parts: z.array(z.string().min(1)).max(MAXIMUM_STEP_THING_COUNT),
  success: z.string().min(1),
  errors: z.array(GuideStepErrorSchema),
  drawing: GuideDrawingSchema.optional(),
  confidence: ConfidenceSchema,
});

const ITEM_LIST_BY_CATEGORY = {
  assembly: "parts",
  recipe: "ingredients",
  find: "objects",
  draw: null,
  general: null,
} as const;

const itemListSchema = z.array(GuidePartSchema).min(1).optional();

export const GuideSchema = z
  .object({
    id: z.string().min(1),
    version: z.number().int().positive(),
    title: z.string().min(1),
    language: z.string().min(1),
    category: GuideCategorySchema,
    parts: itemListSchema,
    ingredients: itemListSchema,
    objects: itemListSchema,
    steps: z.array(GuideStepSchema).min(1),
  })
  .superRefine((guide, context) => {
    const requiredList = ITEM_LIST_BY_CATEGORY[guide.category];

    if (requiredList !== null && guide[requiredList] === undefined) {
      context.addIssue({
        code: "custom",
        path: [requiredList],
        message: `A ${guide.category} guide needs ${requiredList}`,
      });
    }

    const declared = new Set(
      [...(guide.parts ?? []), ...(guide.ingredients ?? []), ...(guide.objects ?? [])].map(
        (part) => part.id,
      ),
    );
    const isEveryPartDeclared = guide.steps.every((step) =>
      step.parts.every((id) => declared.has(id)),
    );

    if (!isEveryPartDeclared) {
      context.addIssue({
        code: "custom",
        path: ["steps"],
        message: "Every step part must be declared",
      });
    }
  });

export type GuidePart = z.infer<typeof GuidePartSchema>;

export type GuideStepError = z.infer<typeof GuideStepErrorSchema>;

export type GuideStep = z.infer<typeof GuideStepSchema>;

export type Guide = z.infer<typeof GuideSchema>;
