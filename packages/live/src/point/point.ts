import { NOOP_LOGGER } from "@ovr/observability/logger";

import { requestGeminiAnswer } from "@ovr/gemini/point/gemini";
import { GEMINI_POINTING_MODEL_ID } from "@ovr/gemini/point/model";
import { requestOpenAIAnswer } from "@ovr/openai/point/openai";
import { OPENAI_POINTING_MODEL_ID } from "@ovr/openai/point/model";
import { keepRequestedLabels, parseModelAnswer } from "@ovr/live/point/answer";
import { POINT_IMAGE_MIME_TYPE } from "@ovr/contracts/point/limits";
import { PointInputSchema, SceneInputSchema } from "@ovr/contracts/point/schema";
import type {
  PointFetcher,
  PointFound,
  PointRequest,
  PointResponse,
  SceneRequest,
} from "@ovr/contracts/point/schema";
import type { Logger } from "@ovr/observability/schema";
import { buildPointPrompt, buildScenePrompt } from "@ovr/live/point/prompt";
import { calculateBase64ByteLength } from "@ovr/contracts/point/size";

function formatFoundPoints(found: readonly PointFound[]) {
  return found.map((pointFound) => ({
    label: pointFound.label,
    point: pointFound.point,
    box: pointFound.box ?? null,
    confidence: pointFound.confidence,
  }));
}

async function requestProviderAnswer(
  provider: "gemini" | "openai",
  request: {
    fetch: PointFetcher;
    apiKey: string;
    image: string;
    prompt: string;
    labels?: readonly string[];
    logger: Logger;
    parentSpanId?: string | null;
  },
): Promise<string> {
  if (provider === "openai") {
    return requestOpenAIAnswer({
      fetch: request.fetch,
      apiKey: request.apiKey,
      model: OPENAI_POINTING_MODEL_ID,
      image: request.image,
      prompt: request.prompt,
      labels: request.labels,
      logger: request.logger,
      parentSpanId: request.parentSpanId,
    });
  }

  return requestGeminiAnswer({
    fetch: request.fetch,
    apiKey: request.apiKey,
    model: GEMINI_POINTING_MODEL_ID,
    image: request.image,
    prompt: request.prompt,
    labels: request.labels,
    logger: request.logger,
    parentSpanId: request.parentSpanId,
  });
}

export async function findPoints(request: PointRequest): Promise<PointResponse> {
  const input = PointInputSchema.parse({
    provider: request.provider ?? "gemini",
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
    const answerText = await requestProviderAnswer(input.provider, {
      fetch: request.fetch,
      apiKey: input.apiKey,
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
    span.fail(error instanceof Error ? error : new Error("Pointing request failed"));
    throw error;
  }
}

export async function scanScene(request: SceneRequest): Promise<PointResponse> {
  const input = SceneInputSchema.parse({
    provider: request.provider ?? "gemini",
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
    const answerText = await requestProviderAnswer(input.provider, {
      fetch: request.fetch,
      apiKey: input.apiKey,
      image: input.image,
      prompt: buildScenePrompt(),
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
