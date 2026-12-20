import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";

import {
  POINT_IMAGE_MIME_TYPE,
  POINT_REQUEST_TIMEOUT_IN_MILLISECONDS,
} from "@ovr/contracts/point/limits";
import { calculateBase64ByteLength } from "@ovr/contracts/point/size";
import { OPENAI_RESPONSES_URL } from "@ovr/openai/live/limits";
import { OpenAIResponseSchema } from "@ovr/openai/point/schema";
import type { OpenAIRequest, OpenAIResponse } from "@ovr/openai/point/schema";

const POINT_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    found: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          point: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
          box: { type: "array", items: { type: "number" }, minItems: 4, maxItems: 4 },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
        required: ["label", "point", "box", "confidence"],
      },
    },
  },
  required: ["found"],
  additionalProperties: false,
};

export async function requestOpenAIAnswer(request: OpenAIRequest): Promise<string> {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("point");
  const span = logger.span(
    "point.fetch",
    {
      provider: "openai",
      model: request.model,
      url: redactUrl(OPENAI_RESPONSES_URL),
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
    response = await request.fetch.call(globalThis, OPENAI_RESPONSES_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${request.apiKey}`,
      },
      body: JSON.stringify(buildBody(request)),
      signal: abortController.signal,
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error("OpenAI pointing request failed");
    span.fail(failure, { timeoutInMilliseconds: POINT_REQUEST_TIMEOUT_IN_MILLISECONDS });
    throw new Error("OpenAI pointing request failed", { cause: error });
  } finally {
    globalThis.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const failure = new Error(`OpenAI pointing request failed with status ${response.status}`);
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
      error instanceof Error ? error : new Error("OpenAI pointing response is malformed");
    span.fail(failure, { status: response.status });
    throw error;
  }
}

function buildBody(request: OpenAIRequest) {
  return {
    model: request.model,
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: request.prompt },
          {
            type: "input_image",
            image_url: `data:${POINT_IMAGE_MIME_TYPE};base64,${request.image}`,
          },
        ],
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "point_answer",
        strict: true,
        schema: POINT_RESPONSE_JSON_SCHEMA,
      },
    },
  };
}

async function readEnvelope(response: Response): Promise<OpenAIResponse> {
  try {
    return OpenAIResponseSchema.parse(await response.json());
  } catch {
    throw new Error("OpenAI pointing response is malformed");
  }
}

function extractAnswerText(envelope: OpenAIResponse): string {
  const parts = envelope.output.flatMap((item) => item.content ?? []);
  const answerText = parts.map((part) => part.text ?? "").join("");

  if (answerText.trim().length === 0) {
    throw new Error("OpenAI pointing response has no answer");
  }

  return answerText;
}
