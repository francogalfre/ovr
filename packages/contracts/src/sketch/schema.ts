import { z } from "zod";

import {
  createClampedNumberSchema,
  createTruncatedTextSchema,
} from "@ovr/contracts/overlay/bounds";
import { FigureColorSchema } from "@ovr/contracts/overlay/figures";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";

export const MAXIMUM_SUBJECT_LENGTH = 120;

export const MAXIMUM_SKETCH_LABEL_LENGTH = 20;

export const MAXIMUM_EMOJI_LENGTH = 16;

export const MAXIMUM_DRAWING_COUNT = 6;

export const MAXIMUM_STROKE_COUNT = 16;

export const MAXIMUM_STROKE_PATH_LENGTH = 800;

export const SKETCH_VIEW_BOX_SIZE = 100;

export const SKETCH_PLACEMENTS = ["center", "left", "right", "top", "bottom"] as const;

export const SKETCH_SIZES = ["small", "medium", "large"] as const;

export const SVG_PATH_DATA_PATTERN = /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE+\-., ]*$/u;

export const SketchPlacementSchema = z.enum(SKETCH_PLACEMENTS);

export type SketchPlacement = z.infer<typeof SketchPlacementSchema>;

export const SketchSizeSchema = z.enum(SKETCH_SIZES);

export type SketchSize = z.infer<typeof SketchSizeSchema>;

export const SketchPathSchema = z
  .string()
  .transform((path) => path.replaceAll(/\s+/gu, " ").trim())
  .pipe(z.string().max(MAXIMUM_STROKE_PATH_LENGTH).regex(SVG_PATH_DATA_PATTERN));

export const SketchStrokeSchema = z.object({
  path: SketchPathSchema,
  color: FigureColorSchema.default("white").catch("white"),
  isFilled: z.boolean().optional().catch(undefined),
});

export type SketchStroke = z.infer<typeof SketchStrokeSchema>;

export type SketchAnswer = {
  drawings: readonly (readonly SketchStroke[])[];
};

const subjectSchema = createTruncatedTextSchema(MAXIMUM_SUBJECT_LENGTH);

const labelSchema = createTruncatedTextSchema(MAXIMUM_SKETCH_LABEL_LENGTH)
  .optional()
  .catch(undefined);

const coordinateSchema = createClampedNumberSchema(0, NORMALIZED_COORDINATE_MAXIMUM);

function createPlainDrawing(subject: string) {
  return { subject, label: undefined, emoji: undefined, color: "white" } as const;
}

const RequestedDrawingSchema = z.union([
  subjectSchema.transform((subject) => createPlainDrawing(subject)),
  z.object({
    subject: subjectSchema,
    label: labelSchema,
    emoji: createTruncatedTextSchema(MAXIMUM_EMOJI_LENGTH).optional().catch(undefined),
    color: FigureColorSchema.default("white").catch("white"),
  }),
]);

export type RequestedDrawing = z.infer<typeof RequestedDrawingSchema>;

const RawSketchArgumentsSchema = z.object({
  drawings: z.array(RequestedDrawingSchema.nullable().catch(null)).catch([]),
  subject: subjectSchema.optional().catch(undefined),
  placement: SketchPlacementSchema.default("center").catch("center"),
  at: z.object({ x: coordinateSchema, y: coordinateSchema }).nullable().default(null).catch(null),
  size: SketchSizeSchema.default("medium").catch("medium"),
});

export const SketchArgumentsSchema = RawSketchArgumentsSchema.transform(limitDrawings).refine(
  (sketchArguments) => sketchArguments.drawings.length > 0,
  "Name at least one subject to draw",
);

export type SketchArguments = z.infer<typeof SketchArgumentsSchema>;

function limitDrawings({ drawings, subject, ...rest }: z.infer<typeof RawSketchArgumentsSchema>) {
  const usable = drawings.filter((drawing) => drawing !== null);

  if (usable.length === 0 && subject !== undefined) {
    usable.push(createPlainDrawing(subject));
  }

  return {
    ...rest,
    drawings: usable.slice(0, MAXIMUM_DRAWING_COUNT),
    skippedSubjects: usable.slice(MAXIMUM_DRAWING_COUNT).map((drawing) => drawing.subject),
  };
}
