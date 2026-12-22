import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";
import type { Span } from "@ovr/observability/schema";

import type { AnswerRequest } from "@ovr/contracts/answer/schema";
import { POINT_IMAGE_MIME_TYPE } from "@ovr/contracts/point/limits";
import { calculateBase64ByteLength } from "@ovr/contracts/point/size";
import { OPENAI_ANSWER_MODEL, OPENAI_RESPONSES_URL } from "@ovr/openai/limits";
import { OpenAIAnswerResponseSchema } from "@ovr/openai/schema";
import { describeOpenAIFailure } from "@ovr/openai/services/failure";

export async function requestOpenAIAnswer(request: AnswerRequest): Promise<string> {
  const span = startAnswerSpan(request);

  try {
    const response = await postAnswerRequest(request);
    const answerText = await readAnswerText(response);

    span.end({ status: response.status });

    return answerText;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("OpenAI answer request failed"));
    throw error;
  }
}

function startAnswerSpan(request: AnswerRequest): Span {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("answer");

  return logger.span(
    "answer.fetch",
    {
      model: OPENAI_ANSWER_MODEL,
      url: redactUrl(OPENAI_RESPONSES_URL),
      responseName: request.responseName,
      mimeType: request.image === null ? null : POINT_IMAGE_MIME_TYPE,
      frameSizeInBytes: request.image === null ? 0 : calculateBase64ByteLength(request.image),
      timeoutInMilliseconds: request.timeoutInMilliseconds,
    },
    request.parentSpanId ?? null,
  );
}

async function postAnswerRequest(request: AnswerRequest): Promise<Response> {
  const response = await fetchWithTimeout(request);

  if (!response.ok) {
    throw new Error(describeOpenAIFailure(response.status));
  }

  return response;
}

async function fetchWithTimeout(request: AnswerRequest): Promise<Response> {
  const abortController = new AbortController();
  const timeoutId = globalThis.setTimeout(
    () => abortController.abort(),
    request.timeoutInMilliseconds,
  );

  try {
    return await request.fetch.call(globalThis, OPENAI_RESPONSES_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${request.apiKey}`,
      },
      body: buildAnswerBody(request),
      signal: abortController.signal,
    });
  } catch (error) {
    const cause = abortController.signal.aborted ? "timeout" : "network";

    throw new Error(`OpenAI answer request failed (${cause})`, { cause: error });
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

function buildAnswerBody(request: AnswerRequest): string {
  const promptPart = { type: "input_text", text: request.prompt };
  const content =
    request.image === null
      ? [promptPart]
      : [
          promptPart,
          {
            type: "input_image",
            image_url: `data:${POINT_IMAGE_MIME_TYPE};base64,${request.image}`,
          },
        ];

  return JSON.stringify({
    model: OPENAI_ANSWER_MODEL,
    store: false,
    input: [{ role: "user", content }],
    text: {
      format: {
        type: "json_schema",
        name: request.responseName,
        strict: true,
        schema: request.responseSchema,
      },
    },
  });
}

async function readAnswerText(response: Response): Promise<string> {
  const parsed = OpenAIAnswerResponseSchema.safeParse(await response.json().catch(() => null));

  if (!parsed.success) {
    throw new Error("OpenAI answer response is malformed");
  }

  const parts = parsed.data.output.flatMap((outputItem) => outputItem.content ?? []);
  const answerText = parts.map((part) => part.text ?? "").join("");

  if (answerText.trim().length === 0) {
    throw new Error("OpenAI answer response has no answer");
  }

  return answerText;
}
