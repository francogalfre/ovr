import { z } from "zod";

import {
  MAXIMUM_CIRCLE_COUNT,
  MAXIMUM_GRID_COUNT,
  SCENE_HALF_SIZE,
} from "@ovr/contracts/object/limits";
import { createClampedNumberSchema } from "@ovr/contracts/overlay/bounds";

const AXES = ["x", "y", "z"] as const;

const axisSchema = z.enum(AXES);

const stepSchema = createClampedNumberSchema(-2 * SCENE_HALF_SIZE, 2 * SCENE_HALF_SIZE);

const gridCountSchema = createClampedNumberSchema(1, MAXIMUM_GRID_COUNT).transform(Math.round);

const circleCountSchema = createClampedNumberSchema(1, MAXIMUM_CIRCLE_COUNT).transform(Math.round);

export const CopySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("grid"),
    count: z.tuple([gridCountSchema, gridCountSchema, gridCountSchema]),
    step: z.tuple([stepSchema, stepSchema, stepSchema]),
  }),
  z.object({
    kind: z.literal("circle"),
    count: z.tuple([circleCountSchema]).rest(z.number()),
    radius: createClampedNumberSchema(0, SCENE_HALF_SIZE).default(0).catch(0),
    axis: axisSchema.default("y").catch("y"),
  }),
  z.object({ kind: z.literal("mirror"), axis: axisSchema.default("x").catch("x") }),
]);

export type Copy = z.infer<typeof CopySchema>;

export type Axis = z.infer<typeof axisSchema>;
