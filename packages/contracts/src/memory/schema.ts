import { z } from "zod";

import { DIRECTIONS, MOVEMENTS } from "@ovr/contracts/hands/limits";
import {
  MAXIMUM_PHOTO_ITEM_COUNT,
  MAXIMUM_PHOTO_NAME_LENGTH,
  MAXIMUM_STEP_THING_COUNT,
  MAXIMUM_TASK_SAY_LENGTH,
  MAXIMUM_TASK_STEP_COUNT,
  MAXIMUM_TASK_SUCCESS_LENGTH,
  MAXIMUM_TASK_TITLE_LENGTH,
} from "@ovr/contracts/guide/limits";
import { GuideStepErrorSchema } from "@ovr/contracts/guide/schema";
import type { JsonValue } from "@ovr/contracts/live/contract";
import { containsCardNumber } from "@ovr/contracts/memory/card";
import {
  MAXIMUM_FACT_COUNT,
  MAXIMUM_FACT_LENGTH,
  MEMORY_HANDS,
  MEMORY_LEVELS,
  MEMORY_UNITS,
  MEMORY_VERSION,
} from "@ovr/contracts/memory/limits";
import { FigureSchema } from "@ovr/contracts/overlay/figures";
import { MAXIMUM_FIGURE_COUNT } from "@ovr/contracts/overlay/limits";
import { MAXIMUM_EMOJI_LENGTH } from "@ovr/contracts/sketch/schema";

const MODEL_KEY_PATTERN = /AIza[\w-]{8,}|AQ\.[\w.-]{8,}|\bsk-[\w-]{8,}/;

const DATA_URL_PATTERN = /data:[\w.+-]*\/[\w.+-]*[;,]/i;

const BASE64_RUN_PATTERN = /[A-Za-z0-9+/_-]{64,}/;

export const MemoryFactSchema = z
  .string({ error: "fact must be text" })
  .transform((text) => text.replaceAll(/\s+/gu, " ").trim())
  .pipe(
    z
      .string()
      .min(1, "fact is empty")
      .max(MAXIMUM_FACT_LENGTH, `fact is over ${MAXIMUM_FACT_LENGTH} characters. Say it shorter`)
      .refine((text) => !DATA_URL_PATTERN.test(text), "Images and files are never remembered")
      .refine((text) => !MODEL_KEY_PATTERN.test(text), "API keys are never remembered")
      .refine((text) => !BASE64_RUN_PATTERN.test(text), "Encoded data is never remembered")
      .refine((text) => !containsCardNumber(text), "Card numbers are never remembered"),
  );

const levelSchema = z.enum(MEMORY_LEVELS, { error: `level must be ${MEMORY_LEVELS.join(", ")}` });

const handSchema = z.enum(MEMORY_HANDS, { error: `hand must be ${MEMORY_HANDS.join(" or ")}` });

const unitsSchema = z.enum(MEMORY_UNITS, { error: `units must be ${MEMORY_UNITS.join(" or ")}` });

export const MemoryProfileSchema = z.object({
  level: levelSchema.optional(),
  hand: handSchema.optional(),
  units: unitsSchema.optional(),
});

export const RememberArgumentsSchema = MemoryProfileSchema.extend({ fact: MemoryFactSchema });

const nameSchema = z.string().min(1).max(MAXIMUM_PHOTO_NAME_LENGTH);

const storedStepSchema = z.object({
  say: z.string().min(1).max(MAXIMUM_TASK_SAY_LENGTH),
  success: z.string().min(1).max(MAXIMUM_TASK_SUCCESS_LENGTH).optional(),
  draw: z
    .array(
      z.object({
        name: nameSchema,
        emoji: z.string().max(MAXIMUM_EMOJI_LENGTH).optional(),
        movement: z.enum(MOVEMENTS).optional().catch(undefined),
        direction: z.enum(DIRECTIONS).optional().catch(undefined),
      }),
    )
    .max(MAXIMUM_STEP_THING_COUNT),
  errors: z.array(GuideStepErrorSchema),
  ["shapes"]: z.array(FigureSchema).max(MAXIMUM_FIGURE_COUNT).optional(),
  confidence: z.literal("low").optional(),
});

export const StoredTaskSchema = z
  .object({
    task: z.object({
      title: z.string().min(1).max(MAXIMUM_TASK_TITLE_LENGTH),
      items: z.array(nameSchema).max(MAXIMUM_PHOTO_ITEM_COUNT),
      steps: z.array(storedStepSchema).min(1).max(MAXIMUM_TASK_STEP_COUNT),
    }),
    stepIndex: z.number().int().min(0),
  })
  .refine(({ task, stepIndex }) => stepIndex < task.steps.length, "stepIndex is out of range");

const keptProfileSchema = z
  .object({
    level: levelSchema.optional().catch(undefined),
    hand: handSchema.optional().catch(undefined),
    units: unitsSchema.optional().catch(undefined),
  })
  .catch({});

const keptFactsSchema = z
  .array(MemoryFactSchema.nullable().catch(null))
  .catch([])
  .transform((facts) => facts.filter((fact) => fact !== null).slice(-MAXIMUM_FACT_COUNT));

export const MemoryRecordSchema = z.object({
  version: z.literal(MEMORY_VERSION),
  profile: keptProfileSchema,
  facts: keptFactsSchema,
  task: StoredTaskSchema.nullable().catch(null),
});

export type MemoryFact = z.infer<typeof MemoryFactSchema>;

export type MemoryProfile = z.infer<typeof MemoryProfileSchema>;

export type RememberArguments = z.infer<typeof RememberArgumentsSchema>;

export type StoredTask = z.infer<typeof StoredTaskSchema>;

export type MemoryRecord = z.infer<typeof MemoryRecordSchema>;

export type MemoryMigration = {
  from: number;
  upgrade: (record: JsonValue) => JsonValue;
};

export type MemoryReading =
  | { status: "readable"; record: MemoryRecord }
  | { status: "newer" }
  | { status: "unreadable" };
