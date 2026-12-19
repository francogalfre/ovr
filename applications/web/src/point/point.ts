import { NOOP_LOGGER } from "@ovr/observability/logger";

import { keepRequestedLabels, parseModelAnswer } from "@/point/answer";
import { requestGeminiAnswer } from "@/point/gemini";
import { POINTING_MODEL_ID } from "@/point/model";
import { POINT_IMAGE_MIME_TYPE } from "@/point/limits";
import { buildPointPrompt, buildScenePrompt } from "@/point/prompt";
import { PointInputSchema, SceneInputSchema } from "@/point/schema";
import type { PointFound, PointRequest, PointResponse, SceneRequest } from "@/point/schema";
import { calculateBase64ByteLength } from "@/point/size";

function formatFoundPoints(found: readonly PointFound[]) {
  return found.map((pointFound) => ({
    label: pointFound.label,
    point: pointFound.point,
    box: pointFound.box ?? null,
    confidence: pointFound.confidence,
  }));
}

export async function findPoints(request: PointRequest): Promise<PointResponse> {
  const input = PointInputSchema.parse({
    apiKey: request.apiKey,
    image: request.image,
    labels: request.labels,
  });
  const logger = (request.logger ?? NOOP_LOGGER).withScope("point");
  const span = logger.span(
    "point.request",
    {
      model: POINTING_MODEL_ID,
      labels: input.labels,
      mimeType: POINT_IMAGE_MIME_TYPE,
      frameSizeInBytes: calculateBase64ByteLength(input.image),
    },
    request.parentSpanId ?? null,
  );

  try {
    const answerText = await requestGeminiAnswer({
      fetch: request.fetch,
      apiKey: input.apiKey,
      model: POINTING_MODEL_ID,
      image: input.image,
      prompt: buildPointPrompt(input.labels),
      labels: input.labels,
      logger,
      parentSpanId: span.spanId,
    });
    const response = parseModelAnswer(answerText);
    const keptResponse = keepRequestedLabels(response, input.labels);

    span.end({ found: formatFoundPoints(keptResponse.found) });

    return keptResponse;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Gemini pointing request failed"));
    throw error;
  }
}

export async function scanScene(request: SceneRequest): Promise<PointResponse> {
  const input = SceneInputSchema.parse({
    apiKey: request.apiKey,
    image: request.image,
  });
  const logger = (request.logger ?? NOOP_LOGGER).withScope("point");
  const span = logger.span("point.request", {
    model: POINTING_MODEL_ID,
    labels: [],
    mimeType: POINT_IMAGE_MIME_TYPE,
    frameSizeInBytes: calculateBase64ByteLength(input.image),
  });

  try {
    const answerText = await requestGeminiAnswer({
      fetch: request.fetch,
      apiKey: input.apiKey,
      model: POINTING_MODEL_ID,
      image: input.image,
      prompt: buildScenePrompt(),
      logger,
      parentSpanId: span.spanId,
    });
    const response = parseModelAnswer(answerText);

    span.end({ found: formatFoundPoints(response.found) });

    return response;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Gemini pointing request failed"));
    throw error;
  }
}
