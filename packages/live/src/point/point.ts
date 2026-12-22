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
import {
  OUTLINE_RESPONSE_SCHEMA,
  POINT_RESPONSE_NAME,
  POINT_RESPONSE_SCHEMA,
} from "@ovr/live/point/format";
import { buildPointPrompt, buildScenePrompt } from "@ovr/live/point/prompt";
import type { PointAnswerRequest } from "@ovr/live/point/schema";
import { selectAnswerService } from "@ovr/live/provider/answer";

function formatFoundPoints(found: readonly PointFound[]) {
  return found.map((pointFound) => ({
    label: pointFound.label,
    point: pointFound.point,
    box: pointFound.box ?? null,
    outlinePointCount: pointFound["outline"]?.length ?? 0,
    confidence: pointFound.confidence,
  }));
}

function requestPointAnswer(request: PointAnswerRequest): Promise<string> {
  const requestAnswer = selectAnswerService(request.provider);

  return requestAnswer({
    quality: "fast",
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
}

export async function findPoints(request: PointRequest): Promise<PointResponse> {
  const input = PointInputSchema.parse({
    provider: request.provider,
    apiKey: request.apiKey,
    image: request.image,
    labels: request.labels,
    outlineLabels: request.outlineLabels,
  });
  const outlineLabels = input.outlineLabels ?? [];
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
    const answerText = await requestPointAnswer({
      provider: input.provider,
      fetch: request.fetch,
      apiKey: input.apiKey,
      image: input.image,
      prompt: buildPointPrompt(input.labels, outlineLabels),
      responseSchema: outlineLabels.length === 0 ? POINT_RESPONSE_SCHEMA : OUTLINE_RESPONSE_SCHEMA,
      logger,
      parentSpanId: span.spanId,
    });
    const response = parseModelAnswer(answerText);
    const keptResponse = keepRequestedLabels(response, input.labels);

    span.end({ found: formatFoundPoints(keptResponse.found) });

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
    const answerText = await requestPointAnswer({
      provider: input.provider,
      fetch: request.fetch,
      apiKey: input.apiKey,
      image: input.image,
      prompt: buildScenePrompt(),
      responseSchema: POINT_RESPONSE_SCHEMA,
      logger,
      parentSpanId: span.spanId,
    });
    const response = parseModelAnswer(answerText);

    span.end({ found: formatFoundPoints(response.found) });

    return response;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Pointing request failed"));
    throw error;
  }
}
