import { z } from "zod";

import { CopySchema } from "@ovr/contracts/object/copies";
import {
  MAXIMUM_COPY_STEP_COUNT,
  MAXIMUM_PROFILE_POINT_COUNT,
  MAXIMUM_TUBE_POINT_COUNT,
  MINIMUM_EXTENT,
  SCENE_HALF_SIZE,
} from "@ovr/contracts/object/limits";
import { createClampedNumberSchema } from "@ovr/contracts/overlay/bounds";
import { FIGURE_COLORS } from "@ovr/contracts/overlay/figures";
import { SketchPathSchema } from "@ovr/contracts/sketch/schema";

export const SOLID_COLORS = [...FIGURE_COLORS, "gray", "black"] as const;

export const SOLID_MATERIALS = [
  "plastic",
  "metal",
  "wood",
  "glass",
  "rubber",
  "fabric",
  "screen",
] as const;

export type SolidMaterial = (typeof SOLID_MATERIALS)[number];

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/u;

const offsetSchema = createClampedNumberSchema(-SCENE_HALF_SIZE, SCENE_HALF_SIZE);

const extentSchema = createClampedNumberSchema(MINIMUM_EXTENT, 2 * SCENE_HALF_SIZE);

const radiusSchema = createClampedNumberSchema(0, SCENE_HALF_SIZE);

const angleSchema = createClampedNumberSchema(-360, 360);

const colorSchema = z.union([z.enum(SOLID_COLORS), z.string().regex(HEX_COLOR_PATTERN)]);

const copiesSchema = z
  .array(CopySchema.nullable().catch(null))
  .default([])
  .catch([])
  .transform((copies) => copies.filter((copy) => copy !== null).slice(0, MAXIMUM_COPY_STEP_COUNT));

const pieceFields = {
  position: z.tuple([offsetSchema, offsetSchema, offsetSchema]),
  rotation: z.tuple([angleSchema, angleSchema, angleSchema]).default([0, 0, 0]).catch([0, 0, 0]),
  color: colorSchema.default("white").catch("white"),
  material: z.enum(SOLID_MATERIALS).default("plastic").catch("plastic"),
  copies: copiesSchema,
};

const sizedFields = {
  ...pieceFields,
  size: z.tuple([extentSchema, extentSchema, extentSchema]).rest(z.number()),
};

const tubeFields = {
  ...pieceFields,
  size: z.tuple([extentSchema]).rest(z.number()),
  points: z
    .array(z.tuple([offsetSchema, offsetSchema, offsetSchema]))
    .min(2)
    .transform((points) => points.slice(0, MAXIMUM_TUBE_POINT_COUNT)),
};

export const PieceSchema = z.discriminatedUnion("solid", [
  z.object({ solid: z.literal("box"), ...sizedFields }),
  z.object({ solid: z.literal("sphere"), ...sizedFields }),
  z.object({ solid: z.literal("cylinder"), ...sizedFields }),
  z.object({ solid: z.literal("cone"), ...sizedFields }),
  z.object({ solid: z.literal("capsule"), ...sizedFields }),
  z.object({
    solid: z.literal("torus"),
    ...pieceFields,
    size: z.tuple([extentSchema, extentSchema]).rest(z.number()),
  }),
  z.object({ solid: z.literal("tube"), ...tubeFields }),
  z.object({ solid: z.literal("curve"), ...tubeFields }),
  z.object({
    solid: z.literal("lathe"),
    ...pieceFields,
    points: z
      .array(z.tuple([radiusSchema, offsetSchema]).rest(z.number()))
      .min(2)
      .transform((points) => points.slice(0, MAXIMUM_PROFILE_POINT_COUNT)),
  }),
  z.object({ solid: z.literal("extrude"), path: SketchPathSchema, ...sizedFields }),
]);

export type Piece = z.infer<typeof PieceSchema>;

export type SolidKind = Piece["solid"];
