import { z } from "zod";

import { PieceSchema } from "@ovr/contracts/object/scene";
import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";

export type SceneRequest = {
  provider: Provider;
  apiKey: string;
  fetch: AnswerFetcher;
  name: string;
  image: string | null;
  logger?: Logger | undefined;
};

export const ModelSceneSchema = z.object({
  pieces: z.array(PieceSchema.nullable().catch(null)),
});

export type ScenePromptRequest = {
  name: string;
  hasImage: boolean;
};
