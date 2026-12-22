import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { JsonObject } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";

export type PointAnswerRequest = {
  provider: Provider;
  fetch: AnswerFetcher;
  apiKey: string;
  image: string;
  prompt: string;
  responseSchema: JsonObject;
  logger: Logger;
  parentSpanId: string | null;
};
