import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import { requestScene } from "@ovr/live/object/object";
import type { Logger } from "@ovr/observability/schema";

import type { SceneLookup } from "@/solid/schema";

export function createSceneLookup(fetch: AnswerFetcher, logger: Logger): SceneLookup {
  return (request) => requestScene({ ...request, fetch, logger });
}

export async function prepareSolids(): Promise<void> {
  const { checkStageSupport } = await import("@/solid/stage");

  checkStageSupport(document.createElement("canvas"));
}
