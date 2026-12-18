import { z } from "zod";

export const EdgeEnvironmentSchema = z.object({
  ALLOWED_ORIGIN: z.url(),
});

export type EdgeEnvironment = z.infer<typeof EdgeEnvironmentSchema>;
