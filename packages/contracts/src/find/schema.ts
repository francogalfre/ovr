import { z } from "zod";

import {
  MAXIMUM_FIND_DESCRIPTION_LENGTH,
  MAXIMUM_FIND_NAME_LENGTH,
  MAXIMUM_FIND_THING_COUNT,
} from "@ovr/contracts/find/limits";

function createLineSchema(maximumLength: number) {
  return z
    .string()
    .transform((text) => text.replaceAll(/\s+/gu, " ").trim().slice(0, maximumLength).trim());
}

const nameSchema = createLineSchema(MAXIMUM_FIND_NAME_LENGTH).pipe(z.string().min(1));

export const FindThingSchema = z.union([
  nameSchema.transform((name) => ({ name, description: undefined })),
  z.object({
    name: nameSchema,
    description: createLineSchema(MAXIMUM_FIND_DESCRIPTION_LENGTH).optional().catch(undefined),
  }),
]);

export const FindArgumentsSchema = z.object({
  things: z.union([
    FindThingSchema.transform((thing) => [thing]),
    z.array(FindThingSchema).min(1).max(MAXIMUM_FIND_THING_COUNT),
  ]),
});

export type FindThing = z.infer<typeof FindThingSchema>;
