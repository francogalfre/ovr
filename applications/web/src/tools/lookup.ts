import { requestSketch } from "@ovr/live/sketch/sketch";
import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Logger } from "@ovr/observability/schema";

import type { SketchLookup } from "@/tools/schema";

export function createSketchLookup(fetch: AnswerFetcher, logger: Logger): SketchLookup {
  return (request) => requestSketch({ ...request, fetch, logger });
}
