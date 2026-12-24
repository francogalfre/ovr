import { z } from "zod";

import {
  createClampedNumberSchema,
  createTruncatedTextSchema,
} from "@ovr/contracts/overlay/bounds";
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
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { SketchStroke } from "@ovr/contracts/sketch/schema";

const coordinateSchema = createClampedNumberSchema(0, NORMALIZED_COORDINATE_MAXIMUM);

const radiusSchema = createClampedNumberSchema(MINIMUM_FIGURE_RADIUS, MAXIMUM_FIGURE_RADIUS);

const sizeSchema = createClampedNumberSchema(MINIMUM_FIGURE_SIZE, MAXIMUM_FIGURE_SIZE);

export const FigurePointSchema = z.object({
  x: coordinateSchema,
  y: coordinateSchema,
});

export type FigurePoint = z.infer<typeof FigurePointSchema>;

export const FIGURE_COLORS = [
  "white",
  "yellow",
  "orange",
  "red",
  "green",
  "blue",
  "pink",
  "brown",
] as const;

export const FigureColorSchema = z.enum(FIGURE_COLORS);

export type FigureColor = z.infer<typeof FigureColorSchema>;

export const FigureWidthSchema = z.enum(["thin", "medium", "thick"]);

export type FigureWidth = z.infer<typeof FigureWidthSchema>;

export const FigureTextSizeSchema = z.enum(["small", "medium", "large"]);

export type FigureTextSize = z.infer<typeof FigureTextSizeSchema>;

const colorSchema = FigureColorSchema.default("white").catch("white");

const figureStyleFields = {
  color: colorSchema,
  width: FigureWidthSchema.default("medium").catch("medium"),
  label: createTruncatedTextSchema(MAXIMUM_FIGURE_LABEL_LENGTH).optional().catch(undefined),
};

const arrowSchema = z.boolean().optional().catch(undefined);

const compositeFields = {
  at: FigurePointSchema,
  size: sizeSchema,
  ...figureStyleFields,
};

const pathFigureSchema = z.object({
  kind: z.literal("path"),
  points: z
    .array(FigurePointSchema)
    .min(2)
    .transform((points) => points.slice(0, MAXIMUM_PATH_POINT_COUNT)),
  closed: z.boolean().default(false).catch(false),
  smooth: z.boolean().default(false).catch(false),
  arrow: arrowSchema,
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
  arrow: arrowSchema,
  ...figureStyleFields,
});

const textFigureSchema = z.object({
  kind: z.literal("text"),
  at: FigurePointSchema,
  text: createTruncatedTextSchema(MAXIMUM_FIGURE_TEXT_LENGTH),
  textSize: FigureTextSizeSchema.default("medium").catch("medium"),
  color: colorSchema,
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
  .array(FigureSchema.nullable().catch(null))
  .transform(keepDrawableFigures);

export type PrimitiveFigure = z.infer<typeof PrimitiveFigureSchema>;
export type CompositeFigure = z.infer<typeof CompositeFigureSchema>;

export type SketchFigure = {
  kind: "sketch";
  center: NormalizedPoint;
  size: number;
  strokes: readonly SketchStroke[];
  label?: string;
};

export type Figure = PrimitiveFigure | CompositeFigure | SketchFigure;
export type PathFigure = Extract<PrimitiveFigure, { kind: "path" }>;
export type CircleFigure = Extract<PrimitiveFigure, { kind: "circle" }>;
export type LineFigure = Extract<PrimitiveFigure, { kind: "line" }>;
export type TextFigure = Extract<PrimitiveFigure, { kind: "text" }>;

export type DrawableFigures = {
  figures: Figure[];
  droppedCount: number;
};

function keepDrawableFigures(candidates: (Figure | null)[]): DrawableFigures {
  const figures = candidates.filter((figure) => figure !== null).slice(0, MAXIMUM_FIGURE_COUNT);

  return { figures, droppedCount: candidates.length - figures.length };
}
