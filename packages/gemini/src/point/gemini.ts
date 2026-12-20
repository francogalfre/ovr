import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";

import {
  POINT_IMAGE_MIME_TYPE,
  POINT_REQUEST_TIMEOUT_IN_MILLISECONDS,
} from "@ovr/contracts/point/limits";
import { GeminiEnvelopeSchema } from "@ovr/gemini/point/schema";
import type { GeminiRequest, GeminiEnvelope } from "@ovr/gemini/point/schema";
import { calculateBase64ByteLength } from "@ovr/contracts/point/size";

const GEMINI_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

const POINT_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    found: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          point: {
            type: "array",
            items: { type: "number" },
            minItems: 2,
            maxItems: 2,
          },
          box: {
            type: "array",
            items: { type: "number" },
            minItems: 4,
            maxItems: 4,
          },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
        required: ["label", "point", "box", "confidence"],
      },
    },
  },
  required: ["found"],
};

export async function requestGeminiAnswer(request: GeminiRequest): Promise<string> {
  const url = buildGeminiUrl(request.model);
  const body = buildGeminiBody(request);
  const logger = (request.logger ?? NOOP_LOGGER).withScope("point");
  const span = logger.span(
    "point.fetch",
    {
      model: request.model,
      url: redactUrl(url),
      labels: request.labels ?? [],
      mimeType: POINT_IMAGE_MIME_TYPE,
      frameSizeInBytes: calculateBase64ByteLength(request.image),
      timeoutInMilliseconds: POINT_REQUEST_TIMEOUT_IN_MILLISECONDS,
    },
    request.parentSpanId ?? null,
  );
  const abortController = new AbortController();
  const timeoutId = globalThis.setTimeout(
    () => abortController.abort(),
    POINT_REQUEST_TIMEOUT_IN_MILLISECONDS,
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
  } catch (error) {
    const failure = error instanceof Error ? error : new Error("Gemini pointing request failed");
    span.fail(failure, { timeoutInMilliseconds: POINT_REQUEST_TIMEOUT_IN_MILLISECONDS });
    throw new Error("Gemini pointing request failed", { cause: error });
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const failure = new Error(`Gemini pointing request failed with status ${response.status}`);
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
      error instanceof Error ? error : new Error("Gemini pointing response is malformed");

    span.fail(failure, { status: response.status });
    throw error;
  }
}

function buildGeminiUrl(model: string): string {
  return `${GEMINI_API_BASE_URL}/${model}:generateContent`;
}

function buildGeminiBody(request: GeminiRequest) {
  return {
    contents: [
      {
        parts: [
          { text: request.prompt },
          { inlineData: { mimeType: POINT_IMAGE_MIME_TYPE, data: request.image } },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: POINT_RESPONSE_JSON_SCHEMA,
    },
  };
}

async function readEnvelope(response: Response): Promise<GeminiEnvelope> {
  try {
    return GeminiEnvelopeSchema.parse(await response.json());
  } catch {
    throw new Error("Gemini pointing response is malformed");
  }
}

function extractAnswerText(envelope: GeminiEnvelope): string {
  const parts = envelope.candidates.flatMap((candidate) => candidate.content?.parts ?? []);
  const answerText = parts.map((part) => part.text ?? "").join("");

  if (answerText.trim().length === 0) {
    throw new Error("Gemini pointing response has no answer");
  }

  return answerText;
}
