import type { SceneAnswer } from "@ovr/contracts/object/scene";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { parseSceneAnswer } from "@ovr/live/object/answer";
import { SCENE_RESPONSE_NAME, SCENE_RESPONSE_SCHEMA } from "@ovr/live/object/format";
import { buildScenePrompt } from "@ovr/live/object/prompt";
import type { SceneRequest } from "@ovr/live/object/schema";
import { selectAnswerService } from "@ovr/live/provider/answer";

const SCENE_TIMEOUT_IN_MILLISECONDS = 15_000;

export async function requestScene(request: SceneRequest): Promise<SceneAnswer> {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("object");
  const span = logger.span("object.request", {
    provider: request.provider,
    objectCount: request.names.length,
  });

  try {
    const answer = await askForScene(request, span.spanId);

    span.end({ pieceCount: answer.objects.flat().length });

    return answer;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Scene request failed"));
    throw error;
  }
}

async function askForScene(request: SceneRequest, spanId: string | null): Promise<SceneAnswer> {
  const requestAnswer = selectAnswerService(request.provider);
  const answerText = await requestAnswer({
    quality: "detailed",
    fetch: request.fetch,
    apiKey: request.apiKey,
    prompt: buildScenePrompt(request.names),
    image: null,
    responseName: SCENE_RESPONSE_NAME,
    responseSchema: SCENE_RESPONSE_SCHEMA,
    timeoutInMilliseconds: SCENE_TIMEOUT_IN_MILLISECONDS,
    logger: request.logger,
    parentSpanId: spanId,
  });

  return parseSceneAnswer(answerText, request.names.length);
}
