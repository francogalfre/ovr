import { z } from "zod";

import {
  MAXIMUM_FIGURE_COUNT,
  MAXIMUM_FIGURE_LABEL_LENGTH,
  MAXIMUM_FIGURE_RADIUS,
  MAXIMUM_FIGURE_SIZE,
  MAXIMUM_FIGURE_TEXT_LENGTH,
  MAXIMUM_PATH_POINT_COUNT,
  MINIMUM_FIGURE_RADIUS,
  MINIMUM_FIGURE_SIZE,
  NORMALIZED_COORDINATE_MAXIMUM,
} from "@ovr/contracts/overlay/limits";

const COORDINATE_MESSAGE = "Coordinates must be between 0 and 1000";

const coordinateSchema = z
  .number()
  .finite()
  .min(0, COORDINATE_MESSAGE)
  .max(NORMALIZED_COORDINATE_MAXIMUM, COORDINATE_MESSAGE);

const radiusSchema = z
  .number()
  .finite()
  .min(MINIMUM_FIGURE_RADIUS, `Radius must be between ${MINIMUM_FIGURE_RADIUS} and 1000`)
  .max(MAXIMUM_FIGURE_RADIUS, `Radius must be between ${MINIMUM_FIGURE_RADIUS} and 1000`);

const sizeSchema = z
  .number()
  .finite()
  .min(MINIMUM_FIGURE_SIZE, `Size must be between ${MINIMUM_FIGURE_SIZE} and 1000`)
  .max(MAXIMUM_FIGURE_SIZE, `Size must be between ${MINIMUM_FIGURE_SIZE} and 1000`);

export const FigurePointSchema = z.object({
  x: coordinateSchema,
  y: coordinateSchema,
});

export type FigurePoint = z.infer<typeof FigurePointSchema>;

export const FigureColorSchema = z.enum(["signal", "corona", "error"]);

export type FigureColor = z.infer<typeof FigureColorSchema>;

export const FigureWidthSchema = z.enum(["thin", "medium", "thick"]);

export type FigureWidth = z.infer<typeof FigureWidthSchema>;

export const FigureTextSizeSchema = z.enum(["small", "medium", "large"]);

export type FigureTextSize = z.infer<typeof FigureTextSizeSchema>;

const figureStyleFields = {
  color: FigureColorSchema.default("signal"),
  width: FigureWidthSchema.default("medium"),
  label: z.string().trim().min(1).max(MAXIMUM_FIGURE_LABEL_LENGTH).optional(),
};

const compositeFields = {
  at: FigurePointSchema,
  size: sizeSchema,
  ...figureStyleFields,
};

const pathFigureSchema = z.object({
  kind: z.literal("path"),
  points: z.array(FigurePointSchema).min(2).max(MAXIMUM_PATH_POINT_COUNT),
  closed: z.boolean().default(false),
  smooth: z.boolean().default(false),
  ...figureStyleFields,
});

const circleFigureSchema = z.object({
  kind: z.literal("circle"),
  center: FigurePointSchema,
  radius: radiusSchema,
  ...figureStyleFields,
});

const lineFigureSchema = z.object({
  kind: z.literal("line"),
  from: FigurePointSchema,
  to: FigurePointSchema,
  ...figureStyleFields,
});

const textFigureSchema = z.object({
  kind: z.literal("text"),
  at: FigurePointSchema,
  text: z.string().trim().min(1).max(MAXIMUM_FIGURE_TEXT_LENGTH),
  size: FigureTextSizeSchema.default("medium"),
  color: FigureColorSchema.default("signal"),
});

export const PrimitiveFigureSchema = z.discriminatedUnion("kind", [
  pathFigureSchema,
  circleFigureSchema,
  lineFigureSchema,
  textFigureSchema,
]);

export const CompositeFigureSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("smiley"), ...compositeFields }),
  z.object({ kind: z.literal("checkmark"), ...compositeFields }),
  z.object({ kind: z.literal("cross"), ...compositeFields }),
  z.object({ kind: z.literal("star"), ...compositeFields }),
  z.object({ kind: z.literal("underline"), ...compositeFields }),
]);

export const FigureSchema = z.union([PrimitiveFigureSchema, CompositeFigureSchema]);

export const FiguresSchema = z
  .array(FigureSchema)
  .min(1)
  .max(MAXIMUM_FIGURE_COUNT, `Draw at most ${MAXIMUM_FIGURE_COUNT} figures per call`);

export type PrimitiveFigure = z.infer<typeof PrimitiveFigureSchema>;
export type CompositeFigure = z.infer<typeof CompositeFigureSchema>;
export type Figure = z.infer<typeof FigureSchema>;
export type PathFigure = Extract<PrimitiveFigure, { kind: "path" }>;
export type CircleFigure = Extract<PrimitiveFigure, { kind: "circle" }>;
export type LineFigure = Extract<PrimitiveFigure, { kind: "line" }>;
export type TextFigure = Extract<PrimitiveFigure, { kind: "text" }>;
