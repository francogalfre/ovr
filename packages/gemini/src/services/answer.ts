import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";
import type { Span } from "@ovr/observability/schema";

import type { AnswerQuality, AnswerRequest, AnswerService } from "@ovr/contracts/answer/schema";
import type { JsonObject } from "@ovr/contracts/live/contract";
import { calculateBase64ByteLength } from "@ovr/contracts/point/size";
import {
  GEMINI_API_BASE_URL,
  GEMINI_IMAGE_MIME_TYPE,
  GEMINI_ANSWER_MODEL,
  GEMINI_DETAILED_ANSWER_MODEL,
  GEMINI_DETAILED_THINKING_LEVEL,
  GEMINI_OVERLOADED_STATUS,
  GEMINI_OVERLOAD_RETRY_DELAY_IN_MILLISECONDS,
  GEMINI_POINTING_MODEL,
  GEMINI_POINTING_THINKING_LEVEL,
} from "@ovr/gemini/limits";
import { describeGeminiFailure } from "@ovr/gemini/services/failure";
import { GeminiEnvelopeSchema } from "@ovr/gemini/services/schema";
import type { GeminiEnvelope } from "@ovr/gemini/services/schema";

export const requestGeminiAnswer: AnswerService = async (request) => {
  const url = buildGeminiUrl(request.quality);
  const span = startAnswerSpan(request, url);
  const response = await sendWithRetry(request, url, span);

  if (!response.ok) {
    const failure = new Error(await describeGeminiFailure(response));

    span.fail(failure, { status: response.status });
    throw failure;
  }

  return readAnswerText(response, span);
};

function startAnswerSpan(request: AnswerRequest, url: string): Span {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("answer");

  return logger.span(
    "answer.fetch",
    {
      model: selectAnswerModel(request.quality),
      url: redactUrl(url),
      responseName: request.responseName,
      mimeType: request.image === null ? null : GEMINI_IMAGE_MIME_TYPE,
      frameSizeInBytes: request.image === null ? 0 : calculateBase64ByteLength(request.image),
      timeoutInMilliseconds: request.timeoutInMilliseconds,
    },
    request.parentSpanId ?? null,
  );
}

async function sendWithRetry(request: AnswerRequest, url: string, span: Span): Promise<Response> {
  const response = await sendAnswerRequest(request, url, span);

  if (response.status !== GEMINI_OVERLOADED_STATUS || request.quality === "pointing") {
    return response;
  }

  await new Promise((resolve) => {
    globalThis.setTimeout(resolve, GEMINI_OVERLOAD_RETRY_DELAY_IN_MILLISECONDS);
  });

  if (request.signal?.aborted || request.reserveExtraRequest?.() === false) {
    return response;
  }

  return sendAnswerRequest(request, url, span);
}

async function sendAnswerRequest(
  request: AnswerRequest,
  url: string,
  span: Span,
): Promise<Response> {
  const abortController = new AbortController();
  const timeoutId = globalThis.setTimeout(
    () => abortController.abort(),
    request.timeoutInMilliseconds,
  );
  const signal =
    request.signal === undefined
      ? abortController.signal
      : AbortSignal.any([abortController.signal, request.signal]);

  try {
    return await request.fetch.call(globalThis, url, buildAnswerInit(request, signal));
  } catch {
    if (request.signal?.aborted) {
      span.cancel({ reason: "superseded" });
      throw new Error("Gemini answer request failed (superseded)");
    }

    const cause = abortController.signal.aborted ? "timeout" : "network";
    const failure = new Error(`Gemini answer request failed (${cause})`);

    span.fail(failure, { timeoutInMilliseconds: request.timeoutInMilliseconds });
    throw failure;
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

function buildAnswerInit(request: AnswerRequest, signal: AbortSignal): RequestInit {
  return {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": request.apiKey,
    },
    body: JSON.stringify(buildGeminiBody(request)),
    signal,
  };
}

async function readAnswerText(response: Response, span: Span): Promise<string> {
  try {
    const envelope = await readEnvelope(response);
    const answerText = extractAnswerText(envelope);

    span.end({ status: response.status });

    return answerText;
  } catch (error) {
    const failure =
      error instanceof Error ? error : new Error("Gemini answer response is malformed");

    span.fail(failure, { status: response.status });
    throw failure;
  }
}

function selectAnswerModel(quality: AnswerQuality): string {
  switch (quality) {
    case "detailed":
      return GEMINI_DETAILED_ANSWER_MODEL;
    case "pointing":
      return GEMINI_POINTING_MODEL;
    case "fast":
      return GEMINI_ANSWER_MODEL;
  }
}

function buildGeminiUrl(quality: AnswerQuality): string {
  return `${GEMINI_API_BASE_URL}/${selectAnswerModel(quality)}:generateContent`;
}

function buildGeminiBody(request: AnswerRequest): JsonObject {
  const parts: JsonObject[] = [{ text: request.prompt }];

  if (request.image !== null) {
    parts.push({
      inlineData: { mimeType: GEMINI_IMAGE_MIME_TYPE, data: request.image },
    });
  }

  return {
    contents: [{ parts }],
    store: false,
    generationConfig: buildGenerationConfiguration(request),
  };
}

function buildGenerationConfiguration(request: AnswerRequest): JsonObject {
  const configuration = {
    responseMimeType: "application/json",
    responseJsonSchema: request.responseSchema,
  };

  if (request.quality === "fast") {
    return configuration;
  }

  const thinkingLevel =
    request.quality === "pointing"
      ? GEMINI_POINTING_THINKING_LEVEL
      : GEMINI_DETAILED_THINKING_LEVEL;

  return { ...configuration, thinkingConfig: { thinkingLevel } };
}

async function readEnvelope(response: Response): Promise<GeminiEnvelope> {
  try {
    return GeminiEnvelopeSchema.parse(await response.json());
  } catch {
    throw new Error("Gemini answer response is malformed");
  }
}

function extractAnswerText(envelope: GeminiEnvelope): string {
  const parts = envelope.candidates.flatMap((candidate) => candidate.content?.parts ?? []);
  const answerText = parts.map((part) => part.text ?? "").join("");

  if (answerText.trim().length === 0) {
    throw new Error("Gemini answer response has no answer");
  }

  return answerText;
}
