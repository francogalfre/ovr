import { z } from "zod";

import { PieceSchema } from "@ovr/contracts/object/scene";
import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";

export type SceneRequest = {
  provider: Provider;
  apiKey: string;
  fetch: AnswerFetcher;
  names: readonly string[];
  logger?: Logger | undefined;
};

const AnsweredObjectSchema = z.object({
  index: z.number().int().optional().catch(undefined),
  pieces: z.array(PieceSchema.nullable().catch(null)),
});

export const ModelSceneSchema = z.object({
  objects: z.array(AnsweredObjectSchema.nullable().catch(null)),
});

export type AnsweredObject = z.infer<typeof AnsweredObjectSchema>;
