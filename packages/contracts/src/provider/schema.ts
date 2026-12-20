import { z } from "zod";

export const ProviderSchema = z.enum(["gemini", "openai"]);

export type Provider = z.infer<typeof ProviderSchema>;
