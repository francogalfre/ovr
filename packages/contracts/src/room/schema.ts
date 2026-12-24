import { z } from "zod";

import { MAXIMUM_OBJECT_NAME_LENGTH, MAXIMUM_TARGET_LENGTH } from "@ovr/contracts/object/schema";
import {
  createClampedNumberSchema,
  createTruncatedTextSchema,
} from "@ovr/contracts/overlay/bounds";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";

export const MINIMUM_RESIZE_FACTOR = 0.25;

export const MAXIMUM_RESIZE_FACTOR = 4;

export const DEFAULT_RESIZE_FACTOR = 1.25;

const coordinateSchema = createClampedNumberSchema(0, NORMALIZED_COORDINATE_MAXIMUM);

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
