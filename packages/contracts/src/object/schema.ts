import { z } from "zod";

import {
  createClampedNumberSchema,
  createTruncatedTextSchema,
} from "@ovr/contracts/overlay/bounds";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";
import { SketchPlacementSchema, SketchSizeSchema } from "@ovr/contracts/sketch/schema";

export const MAXIMUM_OBJECT_COUNT = 6;

export const MAXIMUM_OBJECT_NAME_LENGTH = 200;

export const MAXIMUM_OBJECT_LABEL_LENGTH = 20;

export const MAXIMUM_TARGET_LENGTH = 80;

export const MINIMUM_SIZE_IN_CENTIMETERS = 2;

export const MAXIMUM_SIZE_IN_CENTIMETERS = 200;

const MAXIMUM_EMOJI_LENGTH = 16;

const nameSchema = createTruncatedTextSchema(MAXIMUM_OBJECT_NAME_LENGTH);

const coordinateSchema = createClampedNumberSchema(0, NORMALIZED_COORDINATE_MAXIMUM);

function createOptionalText(maximumLength: number) {
  return createTruncatedTextSchema(maximumLength).optional().catch(undefined);
}

function createPlainObject(name: string) {
  return {
    name,
    label: undefined,
    emoji: undefined,
    target: undefined,
    fromCamera: false,
    centimeters: undefined,
  };
}

const RequestedObjectSchema = z.union([
  nameSchema.transform(createPlainObject),
  z.object({
    name: nameSchema,
    label: createOptionalText(MAXIMUM_OBJECT_LABEL_LENGTH),
    emoji: createOptionalText(MAXIMUM_EMOJI_LENGTH),
    target: createOptionalText(MAXIMUM_TARGET_LENGTH),
    fromCamera: z.boolean().default(false).catch(false),
    centimeters: createClampedNumberSchema(MINIMUM_SIZE_IN_CENTIMETERS, MAXIMUM_SIZE_IN_CENTIMETERS)
      .optional()
      .catch(undefined),
  }),
]);

export type RequestedObject = z.infer<typeof RequestedObjectSchema>;

const RawObjectArgumentsSchema = z.object({
  objects: z.array(RequestedObjectSchema.nullable().catch(null)).catch([]),
  placement: SketchPlacementSchema.default("center").catch("center"),
  at: z.object({ x: coordinateSchema, y: coordinateSchema }).nullable().default(null).catch(null),
  size: SketchSizeSchema.default("medium").catch("medium"),
});

export const ObjectArgumentsSchema = RawObjectArgumentsSchema.transform(limitObjects).refine(
  (objectArguments) => objectArguments.objects.length > 0,
  "Name at least one object",
);

export type ObjectArguments = z.infer<typeof ObjectArgumentsSchema>;

function limitObjects({ objects, ...rest }: z.infer<typeof RawObjectArgumentsSchema>) {
  const usable = objects.filter((object) => object !== null);

  return {
    ...rest,
    objects: usable.slice(0, MAXIMUM_OBJECT_COUNT),
    skippedNames: usable.slice(MAXIMUM_OBJECT_COUNT).map((object) => object.name),
  };
}
