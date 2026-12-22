import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";

export type SketchRequest = {
  provider: Provider;
  apiKey: string;
  fetch: AnswerFetcher;
  subject: string;
  logger?: Logger | undefined;
  parentSpanId?: string | null | undefined;
};
