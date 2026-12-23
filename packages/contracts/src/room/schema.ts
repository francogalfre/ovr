import { z } from "zod";

import { MAXIMUM_OBJECT_NAME_LENGTH, MAXIMUM_TARGET_LENGTH } from "@ovr/contracts/object/schema";
import {
  createClampedNumberSchema,
  createTruncatedTextSchema,
} from "@ovr/contracts/overlay/bounds";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";

export const MINIMUM_SIZE_IN_CENTIMETERS = 2;

export const MAXIMUM_SIZE_IN_CENTIMETERS = 200;

export const MINIMUM_RESIZE_FACTOR = 0.25;

export const MAXIMUM_RESIZE_FACTOR = 4;

export const DEFAULT_RESIZE_FACTOR = 1.25;

const coordinateSchema = createClampedNumberSchema(0, NORMALIZED_COORDINATE_MAXIMUM);

const SizedObjectSchema = z.object({
  name: createTruncatedTextSchema(MAXIMUM_OBJECT_NAME_LENGTH),
  centimeters: createClampedNumberSchema(MINIMUM_SIZE_IN_CENTIMETERS, MAXIMUM_SIZE_IN_CENTIMETERS),
});

export const ObjectSizesSchema = z
  .object({ objects: z.array(SizedObjectSchema.nullable().catch(null)) })
  .catch({ objects: [] })
  .transform(({ objects }) => objects.filter((object) => object !== null));

export type SizedObject = z.infer<typeof SizedObjectSchema>;

export const RoomArgumentsSchema = z.object({
  action: z.enum(["move", "remove", "resize"]),
  name: createTruncatedTextSchema(MAXIMUM_OBJECT_NAME_LENGTH),
  target: createTruncatedTextSchema(MAXIMUM_TARGET_LENGTH).optional().catch(undefined),
  at: z.object({ x: coordinateSchema, y: coordinateSchema }).optional().catch(undefined),
  factor: createClampedNumberSchema(MINIMUM_RESIZE_FACTOR, MAXIMUM_RESIZE_FACTOR)
    .optional()
    .catch(undefined),
});

export type RoomArguments = z.infer<typeof RoomArgumentsSchema>;
