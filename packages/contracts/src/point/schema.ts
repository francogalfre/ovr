import { z } from "zod";

import type { Logger } from "@ovr/observability/schema";

import { ProviderSchema } from "@ovr/contracts/provider/schema";
import {
  MAXIMUM_IMAGE_BYTES,
  MAXIMUM_LABEL_COUNT,
  MAXIMUM_OUTLINE_POINT_COUNT,
  MINIMUM_OUTLINE_POINT_COUNT,
} from "@ovr/contracts/point/limits";

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

const coordinateSchema = z.number().finite();

export const CoordinatesSchema = z.tuple([coordinateSchema, coordinateSchema]);

export const BoxSchema = z.tuple([
  coordinateSchema,
  coordinateSchema,
  coordinateSchema,
  coordinateSchema,
]);

export type Coordinates = z.infer<typeof CoordinatesSchema>;
export type Box = z.infer<typeof BoxSchema>;

export const ModelFoundSchema = z.object({
  label: z.string(),
  point: CoordinatesSchema,
  box: BoxSchema.optional(),
  ["outline"]: z
    .array(CoordinatesSchema)
    .max(MAXIMUM_OUTLINE_POINT_COUNT)
    .optional()
    .catch(undefined),
  confidence: coordinateSchema,
});

export const ModelAnswerSchema = z.object({
  found: z.array(ModelFoundSchema),
});

export type ModelFound = z.infer<typeof ModelFoundSchema>;
export type ModelAnswer = z.infer<typeof ModelAnswerSchema>;

export const PointFoundSchema = z.object({
  label: z.string().min(1),
  point: CoordinatesSchema,
  box: BoxSchema.optional(),
  ["outline"]: z
    .array(CoordinatesSchema)
    .min(MINIMUM_OUTLINE_POINT_COUNT)
    .max(MAXIMUM_OUTLINE_POINT_COUNT)
    .optional(),
  confidence: z.number().min(0).max(1),
});

export const PointResponseSchema = z.object({
  found: z.array(PointFoundSchema),
});

export type PointFound = z.infer<typeof PointFoundSchema>;
export type PointResponse = z.infer<typeof PointResponseSchema>;

export type PointFetcher = (url: string, options: RequestInit) => Promise<Response>;

export const PointInputSchema = z.object({
  provider: ProviderSchema,
  apiKey: z.string().min(1, "Point request needs an API key"),
  image: z.string().refine(isValidBase64Image, {
    message: "Point image must be base64 JPEG data up to 400 KB",
  }),
  labels: z
    .array(z.string().trim().min(1))
    .min(1)
    .max(MAXIMUM_LABEL_COUNT, `Point request accepts at most ${MAXIMUM_LABEL_COUNT} labels`),
  outlineLabels: z.array(z.string().trim().min(1)).max(MAXIMUM_LABEL_COUNT).optional(),
});

export const SceneInputSchema = z.object({
  provider: ProviderSchema,
  apiKey: z.string().min(1, "Point request needs an API key"),
  image: z.string().refine(isValidBase64Image, {
    message: "Point image must be base64 JPEG data up to 400 KB",
  }),
});

export type PointInput = z.infer<typeof PointInputSchema>;
export type SceneInput = z.infer<typeof SceneInputSchema>;

export type PointRequest = PointInput & {
  fetch: PointFetcher;
  logger?: Logger;
  parentSpanId?: string;
};

export type SceneRequest = SceneInput & {
  fetch: PointFetcher;
  logger?: Logger;
};

function isValidBase64Image(image: string): boolean {
  if (!BASE64_PATTERN.test(image)) {
    return false;
  }

  if (image.length % 4 !== 0) {
    return false;
  }

  return calculateDecodedByteLength(image) <= MAXIMUM_IMAGE_BYTES;
}

function calculateDecodedByteLength(base64Image: string): number {
  const paddingLength = base64Image.endsWith("==") ? 2 : base64Image.endsWith("=") ? 1 : 0;

  return (base64Image.length * 3) / 4 - paddingLength;
}
