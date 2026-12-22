import { z } from "zod";

import { createClampedNumberSchema } from "@ovr/contracts/overlay/bounds";
import { FIGURE_COLORS } from "@ovr/contracts/overlay/figures";
import { SketchPathSchema } from "@ovr/contracts/sketch/schema";

export const MAXIMUM_PIECE_COUNT = 24;

export const MAXIMUM_PROFILE_POINT_COUNT = 24;

export const SCENE_HALF_SIZE = 50;

export const SOLID_COLORS = [...FIGURE_COLORS, "gray", "black"] as const;

export type SolidColor = (typeof SOLID_COLORS)[number];

const offsetSchema = createClampedNumberSchema(-SCENE_HALF_SIZE, SCENE_HALF_SIZE);

const extentSchema = createClampedNumberSchema(1, 2 * SCENE_HALF_SIZE);

const radiusSchema = createClampedNumberSchema(0, SCENE_HALF_SIZE);

const angleSchema = createClampedNumberSchema(-360, 360);

const pieceFields = {
  position: z.tuple([offsetSchema, offsetSchema, offsetSchema]),
  rotation: z.tuple([angleSchema, angleSchema, angleSchema]).default([0, 0, 0]).catch([0, 0, 0]),
  color: z.enum(SOLID_COLORS).default("white").catch("white"),
};

const sizedFields = {
  ...pieceFields,
  size: z.tuple([extentSchema, extentSchema, extentSchema]),
};

export const PieceSchema = z.discriminatedUnion("solid", [
  z.object({ solid: z.literal("box"), ...sizedFields }),
  z.object({ solid: z.literal("sphere"), ...sizedFields }),
  z.object({ solid: z.literal("cylinder"), ...sizedFields }),
  z.object({ solid: z.literal("cone"), ...sizedFields }),
  z.object({
    solid: z.literal("lathe"),
    points: z
      .array(z.tuple([radiusSchema, offsetSchema]))
      .min(2)
      .transform((points) => points.slice(0, MAXIMUM_PROFILE_POINT_COUNT)),
    ...pieceFields,
  }),
  z.object({
    solid: z.literal("extrude"),
    path: SketchPathSchema,
    depth: extentSchema,
    ...pieceFields,
  }),
]);

export type Piece = z.infer<typeof PieceSchema>;

export type SceneAnswer = {
  objects: readonly (readonly Piece[])[];
};
