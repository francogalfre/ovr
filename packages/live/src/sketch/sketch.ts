import type { AnswerQuality } from "@ovr/contracts/answer/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { SketchAnswer } from "@ovr/contracts/sketch/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { selectAnswerService } from "@ovr/live/provider/answer";
import { parseSketchAnswer } from "@ovr/live/sketch/answer";
import { SKETCH_RESPONSE_NAME, SKETCH_RESPONSE_SCHEMA } from "@ovr/live/sketch/format";
import { buildSketchPrompt } from "@ovr/live/sketch/prompt";
import type { SketchAttempt, SketchRequest } from "@ovr/live/sketch/schema";

const SKETCH_TIMEOUT_IN_MILLISECONDS = 15_000;

const REJECTED_KEY_MARKER = "invalid_api_key";

const UNREADABLE_ANSWER_MARKERS = ["malformed", "no drawable strokes", "has no answer"] as const;

export async function requestSketch(request: SketchRequest): Promise<SketchAnswer> {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("sketch");
  const span = logger.span(
    "sketch.request",
    { provider: request.provider, drawingCount: request.subjects.length },
    request.parentSpanId ?? null,
  );

  try {
    const answer = await requestWithFallback({ request, logger, parentSpanId: span.spanId });

    span.end({ strokeCount: answer.drawings.flat().length });

    return answer;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Sketch request failed"));
    throw error;
  }
}

async function requestWithFallback(attempt: SketchAttempt): Promise<SketchAnswer> {
  try {
    return await requestQuality(attempt, "detailed");
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Sketch request failed";

    if (!canSecondAttemptHelp(attempt.request.provider, reason)) {
      throw error;
    }

    attempt.logger.warn("sketch.fallback", { reason });

    return requestQuality(attempt, "fast");
  }
}

function canSecondAttemptHelp(provider: Provider, reason: string): boolean {
  if (reason.includes(REJECTED_KEY_MARKER)) {
    return false;
  }

  return (
    provider === "gemini" || UNREADABLE_ANSWER_MARKERS.some((marker) => reason.includes(marker))
  );
}

async function requestQuality(
  attempt: SketchAttempt,
  quality: AnswerQuality,
): Promise<SketchAnswer> {
  const { request } = attempt;
  const requestAnswer = selectAnswerService(request.provider);
  const answerText = await requestAnswer({
    quality,
    fetch: request.fetch,
    apiKey: request.apiKey,
    prompt: buildSketchPrompt(request.subjects),
    image: null,
    responseName: SKETCH_RESPONSE_NAME,
    responseSchema: SKETCH_RESPONSE_SCHEMA,
    timeoutInMilliseconds: SKETCH_TIMEOUT_IN_MILLISECONDS,
    logger: attempt.logger,
    parentSpanId: attempt.parentSpanId,
  });

  return parseSketchAnswer(answerText, request.subjects.length);
}
