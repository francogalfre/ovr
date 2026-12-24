import { NOOP_LOGGER } from "@ovr/observability/logger";

import {
  POINT_IMAGE_MIME_TYPE,
  POINT_REQUEST_TIMEOUT_IN_MILLISECONDS,
} from "@ovr/contracts/point/limits";
import { PointInputSchema, SceneInputSchema } from "@ovr/contracts/point/schema";
import type {
  PointFound,
  PointRequest,
  PointResponse,
  SceneRequest,
} from "@ovr/contracts/point/schema";
import { calculateBase64ByteLength } from "@ovr/contracts/point/size";
import { keepRequestedLabels, parseModelAnswer } from "@ovr/live/point/answer";
import { POINT_RESPONSE_NAME, POINT_RESPONSE_SCHEMA } from "@ovr/live/point/format";
import { buildPointPrompt, buildScenePrompt } from "@ovr/live/point/prompt";
import { raceRequests } from "@ovr/live/point/race";
import type { PointAnswerRequest, RaceOutcome } from "@ovr/live/point/schema";
import { selectAnswerService } from "@ovr/live/provider/answer";

const MILLISECONDS_PER_SECOND = 1000;

function formatFoundPoints(found: readonly PointFound[]) {
  return found.map((pointFound) => ({
    label: pointFound.label,
    point: pointFound.point,
    box: pointFound.box ?? null,
    confidence: pointFound.confidence,
  }));
}

async function requestPointAnswer(
  request: PointAnswerRequest,
): Promise<RaceOutcome<PointResponse>> {
  const requestAnswer = selectAnswerService(request.provider);
  const attempt = async (signal?: AbortSignal): Promise<PointResponse> => {
    const answerText = await requestAnswer({
      quality: "fast",
      signal,
      isHedged: true,
      fetch: request.fetch,
      apiKey: request.apiKey,
      prompt: request.prompt,
      image: request.image,
      responseName: POINT_RESPONSE_NAME,
      responseSchema: request.responseSchema,
      timeoutInMilliseconds: POINT_REQUEST_TIMEOUT_IN_MILLISECONDS,
      logger: request.logger,
      parentSpanId: request.parentSpanId,
    });

    return parseModelAnswer(answerText);
  };

  if (request.provider === "openai") {
    return askOnce(attempt);
  }

  return raceRequests({ reserveExtraRequest: request.reserveExtraRequest, attempt });
}

async function askOnce(attempt: () => Promise<PointResponse>): Promise<RaceOutcome<PointResponse>> {
  const startedAt = performance.now();
  const answer = await attempt();

  return {
    answer,
    hasStartedSecondRequest: false,
    seconds: (performance.now() - startedAt) / MILLISECONDS_PER_SECOND,
  };
}

function describeRace({ hasStartedSecondRequest, seconds }: RaceOutcome<PointResponse>) {
  return { hasStartedSecondRequest, seconds };
}

export async function findPoints(request: PointRequest): Promise<PointResponse> {
  const input = PointInputSchema.parse({
    provider: request.provider,
    apiKey: request.apiKey,
    image: request.image,
    labels: request.labels,
  });
  const logger = (request.logger ?? NOOP_LOGGER).withScope("point");
  const span = logger.span(
    "point.request",
    {
      provider: input.provider,
      labels: input.labels,
      mimeType: POINT_IMAGE_MIME_TYPE,
      frameSizeInBytes: calculateBase64ByteLength(input.image),
    },
    request.parentSpanId ?? null,
  );

  try {
    const outcome = await requestPointAnswer({
      provider: input.provider,
      fetch: request.fetch,
      apiKey: input.apiKey,
      image: input.image,
      reserveExtraRequest: request.reserveExtraRequest,
      prompt: buildPointPrompt(input.labels),
      responseSchema: POINT_RESPONSE_SCHEMA,
      logger,
      parentSpanId: span.spanId,
    });
    const keptResponse = keepRequestedLabels(outcome.answer, input.labels);

    span.end({ found: formatFoundPoints(keptResponse.found), ...describeRace(outcome) });

    return keptResponse;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Pointing request failed"));
    throw error;
  }
}

export async function scanScene(request: SceneRequest): Promise<PointResponse> {
  const input = SceneInputSchema.parse({
    provider: request.provider,
    apiKey: request.apiKey,
    image: request.image,
  });
  const logger = (request.logger ?? NOOP_LOGGER).withScope("point");
  const span = logger.span("point.request", {
    provider: input.provider,
    labels: [],
    mimeType: POINT_IMAGE_MIME_TYPE,
    frameSizeInBytes: calculateBase64ByteLength(input.image),
  });

  try {
    const outcome = await requestPointAnswer({
      provider: input.provider,
      fetch: request.fetch,
      apiKey: input.apiKey,
      image: input.image,
      prompt: buildScenePrompt(),
      responseSchema: POINT_RESPONSE_SCHEMA,
      logger,
      parentSpanId: span.spanId,
    });
    span.end({ found: formatFoundPoints(outcome.answer.found), ...describeRace(outcome) });

    return outcome.answer;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Pointing request failed"));
    throw error;
  }
}
