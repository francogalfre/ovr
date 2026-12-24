import { z } from "zod";

import {
  MAXIMUM_STEP_THING_COUNT,
  MAXIMUM_TASK_ITEM_COUNT,
  MAXIMUM_TASK_NAME_LENGTH,
  MAXIMUM_TASK_SAY_LENGTH,
  MAXIMUM_TASK_STEP_COUNT,
  MAXIMUM_TASK_SUCCESS_LENGTH,
  MAXIMUM_TASK_TITLE_LENGTH,
  MINIMUM_TASK_STEP_COUNT,
} from "@ovr/contracts/guide/limits";
import type { GuideStepError } from "@ovr/contracts/guide/schema";
import { createTruncatedTextSchema } from "@ovr/contracts/overlay/bounds";
import type { Figure } from "@ovr/contracts/overlay/figures";
import { DIRECTIONS, MOVEMENTS } from "@ovr/contracts/hands/limits";
import type { Direction, Movement } from "@ovr/contracts/hands/schema";
import { MAXIMUM_EMOJI_LENGTH } from "@ovr/contracts/sketch/schema";

export type TaskThing = {
  name: string;
  emoji?: string | undefined;
  movement?: Movement | undefined;
  direction?: Direction | undefined;
};

export type TaskStep = {
  say: string;
  success?: string | undefined;
  draw: readonly TaskThing[];
  errors: readonly GuideStepError[];
  ["shapes"]?: readonly Figure[] | undefined;
  confidence?: "low" | undefined;
};

export type Task = {
  title: string;
  items: readonly string[];
  steps: readonly TaskStep[];
};

function createLineSchema(maximumLength: number) {
  return z
    .string()
    .transform((text) => text.replaceAll(/\s+/gu, " ").trim().slice(0, maximumLength))
    .pipe(z.string().min(1));
}

const nameSchema = createLineSchema(MAXIMUM_TASK_NAME_LENGTH);

const thingSchema = z.object({
  name: nameSchema,
  emoji: createTruncatedTextSchema(MAXIMUM_EMOJI_LENGTH).optional().catch(undefined),
  movement: z.enum(MOVEMENTS).optional().catch(undefined),
  direction: z.enum(DIRECTIONS).optional().catch(undefined),
});

const stepSchema = z.object({
  say: createLineSchema(MAXIMUM_TASK_SAY_LENGTH),
  success: createLineSchema(MAXIMUM_TASK_SUCCESS_LENGTH).optional().catch(undefined),
  draw: z
    .array(thingSchema.nullable().catch(null))
    .catch([])
    .default([])
    .transform((things) =>
      things.filter((thing) => thing !== null).slice(0, MAXIMUM_STEP_THING_COUNT),
    ),
});

export const StartTaskArgumentsSchema = z
  .object({
    title: createLineSchema(MAXIMUM_TASK_TITLE_LENGTH),
    items: z
      .array(nameSchema)
      .catch([])
      .default([])
      .transform((items) => items.slice(0, MAXIMUM_TASK_ITEM_COUNT)),
    steps: z.array(stepSchema).min(MINIMUM_TASK_STEP_COUNT).max(MAXIMUM_TASK_STEP_COUNT),
  })
  .transform(({ title, items, steps }): Task => ({
    title,
    items,
    steps: steps.map((step) => ({ ...step, errors: [] })),
  }));
