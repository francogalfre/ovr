import { z } from "zod";

import { FigureColorSchema, FiguresSchema } from "@ovr/contracts/overlay/figures";
import {
  MAXIMUM_OVERLAY_ITEM_COUNT,
  MINIMUM_OVERLAY_ITEM_COUNT,
} from "@ovr/contracts/overlay/limits";

export const DrawingStyleSchema = z.enum(["normal", "error"]);

export const DrawingKindSchema = z.enum([
  "ring",
  "arrow",
  "box",
  "outline",
  "label",
  "figure",
  "diagram",
]);

export type DrawingStyle = z.infer<typeof DrawingStyleSchema>;

export type DrawingKind = z.infer<typeof DrawingKindSchema>;

export type NormalizedPoint = {
  x: number;
  y: number;
};

export type NormalizedBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PixelPoint = {
  x: number;
  y: number;
};

export type PixelSize = {
  width: number;
  height: number;
};

const shortTextSchema = z.string().trim().min(1);

const inkSchema = FigureColorSchema.optional().catch(undefined);

export const OverlayItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("ring"),
    target: shortTextSchema,
    style: DrawingStyleSchema.default("normal"),
    color: inkSchema,
  }),
  z.object({
    kind: z.literal("arrow"),
    target: shortTextSchema,
    to: shortTextSchema,
    style: DrawingStyleSchema.default("normal"),
    color: inkSchema,
  }),
  z.object({
    kind: z.literal("box"),
    target: shortTextSchema,
    style: DrawingStyleSchema.default("normal"),
    color: inkSchema,
  }),
  z.object({
    kind: z.literal("outline"),
    target: shortTextSchema,
    text: z.string().trim().optional(),
    style: DrawingStyleSchema.default("normal"),
    color: inkSchema,
  }),
  z.object({
    kind: z.literal("label"),
    target: shortTextSchema,
    text: shortTextSchema,
    style: DrawingStyleSchema.default("normal"),
    color: inkSchema,
  }),
]);

export const OverlayArgumentsSchema = z
  .object({
    items: z
      .array(OverlayItemSchema)
      .min(MINIMUM_OVERLAY_ITEM_COUNT)
      .max(MAXIMUM_OVERLAY_ITEM_COUNT)
      .default([]),
    ["shapes"]: FiguresSchema.optional(),
    keep: z.boolean().optional(),
  })
  .superRefine((argumentsWithoutValidation, context) => {
    const hasItems = argumentsWithoutValidation.items.length > 0;
    const hasFigures = (argumentsWithoutValidation["shapes"]?.figures.length ?? 0) > 0;

    if (!hasItems && !hasFigures) {
      context.addIssue({
        code: "custom",
        path: ["marks"],
        message: "Draw at least one item or one valid freeform figure",
      });
    }
  });

export type OverlayItem = z.infer<typeof OverlayItemSchema>;
export type RingOverlayItem = Extract<OverlayItem, { kind: "ring" }>;
export type ArrowOverlayItem = Extract<OverlayItem, { kind: "arrow" }>;
export type BoxOverlayItem = Extract<OverlayItem, { kind: "box" }>;
export type OutlineOverlayItem = Extract<OverlayItem, { kind: "outline" }>;
export type LabelOverlayItem = Extract<OverlayItem, { kind: "label" }>;
export type OverlayArguments = z.infer<typeof OverlayArgumentsSchema>;

export type OverlayOutput = {
  drawn: string[];
  missing: string[];
  reason?: string;
  error?: string;
  droppedFigureCount?: number;
};
