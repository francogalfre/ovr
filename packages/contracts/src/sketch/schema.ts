import { z } from "zod";

export const MAXIMUM_SUBJECT_LENGTH = 120;

export const MAXIMUM_STROKE_COUNT = 24;

export const MAXIMUM_STROKE_POINT_COUNT = 48;

export const SKETCH_PLACEMENTS = ["center", "left", "right", "top", "bottom"] as const;

export const SketchPlacementSchema = z.enum(SKETCH_PLACEMENTS);

export type SketchPlacement = z.infer<typeof SketchPlacementSchema>;

export const SketchArgumentsSchema = z.object({
  subject: z.string().trim().min(1).max(MAXIMUM_SUBJECT_LENGTH),
  placement: SketchPlacementSchema.default("center"),
});

export type SketchArguments = z.infer<typeof SketchArgumentsSchema>;

export const SketchStrokeSchema = z.object({
  points: z
    .array(z.tuple([z.number().finite(), z.number().finite()]))
    .min(2)
    .max(MAXIMUM_STROKE_POINT_COUNT),
  isClosed: z.boolean(),
  isSmooth: z.boolean(),
});

export type SketchStroke = z.infer<typeof SketchStrokeSchema>;

export const SketchAnswerSchema = z.object({
  strokes: z.array(SketchStrokeSchema).min(1).max(MAXIMUM_STROKE_COUNT),
});

export type SketchAnswer = z.infer<typeof SketchAnswerSchema>;
