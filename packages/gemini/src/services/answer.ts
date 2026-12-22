import { z } from "zod";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";

import type { AnswerRequest, AnswerService } from "@ovr/contracts/answer/schema";
import type { JsonObject } from "@ovr/contracts/live/contract";
import { calculateBase64ByteLength } from "@ovr/contracts/point/size";
import {
  GEMINI_API_BASE_URL,
  GEMINI_IMAGE_MIME_TYPE,
  GEMINI_ANSWER_MODEL,
} from "@ovr/gemini/limits";
import { describeGeminiFailure } from "@ovr/gemini/services/failure";

const GeminiPartSchema = z.object({
  text: z.string().optional(),
});

const GeminiCandidateSchema = z.object({
  content: z
    .object({
      parts: z.array(GeminiPartSchema),
    })
    .optional(),
});

const GeminiEnvelopeSchema = z.object({
  candidates: z.array(GeminiCandidateSchema).min(1),
});

type GeminiEnvelope = z.infer<typeof GeminiEnvelopeSchema>;

export const requestGeminiAnswer: AnswerService = async (request) => {
  const url = buildGeminiUrl();
  const body = buildGeminiBody(request);
  const logger = (request.logger ?? NOOP_LOGGER).withScope("answer");
  const span = logger.span(
    "answer.fetch",
    {
      model: GEMINI_ANSWER_MODEL,
      url: redactUrl(url),
      responseName: request.responseName,
      mimeType: request.image === null ? null : GEMINI_IMAGE_MIME_TYPE,
      frameSizeInBytes: request.image === null ? 0 : calculateBase64ByteLength(request.image),
      timeoutInMilliseconds: request.timeoutInMilliseconds,
    },
    request.parentSpanId ?? null,
  );
  const abortController = new AbortController();
  const timeoutId = globalThis.setTimeout(
    () => abortController.abort(),
    request.timeoutInMilliseconds,
  );
  let response: Response;

  try {
    response = await request.fetch.call(globalThis, url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": request.apiKey,
      },
      body: JSON.stringify(body),
      signal: abortController.signal,
    });
  } catch {
    const failure = new Error("Gemini answer request failed");

    span.fail(failure, { timeoutInMilliseconds: request.timeoutInMilliseconds });
    throw failure;
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const failure = new Error(await describeGeminiFailure(response));

    span.fail(failure, { status: response.status });
    throw failure;
  }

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
};

function buildGeminiUrl(): string {
  return `${GEMINI_API_BASE_URL}/${GEMINI_ANSWER_MODEL}:generateContent`;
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
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: request.responseSchema,
    },
  };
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
