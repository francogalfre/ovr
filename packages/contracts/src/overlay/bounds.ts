import { z } from "zod";

export function createClampedNumberSchema(minimum: number, maximum: number): z.ZodType<number> {
  return z
    .number()
    .finite()
    .transform((number) => Math.min(Math.max(number, minimum), maximum));
}

export function createTruncatedTextSchema(maximumLength: number): z.ZodType<string> {
  return z
    .string()
    .trim()
    .min(1)
    .transform((text) => text.slice(0, maximumLength).trim());
}
