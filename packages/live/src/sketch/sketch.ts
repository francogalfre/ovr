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

const RESCUE_DELAY_IN_MILLISECONDS = 8_000;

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
    const answer = await requestWithRescue({ request, logger, parentSpanId: span.spanId });

    span.end({ strokeCount: answer.drawings.flat().length });

    return answer;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Sketch request failed"));
    throw error;
  }
}

function requestWithRescue(attempt: SketchAttempt): Promise<SketchAnswer> {
  const detailed = requestQuality(attempt, "detailed");
  const rescue = waitForRescue(attempt, detailed).then((reason) => {
    attempt.logger.warn("sketch.rescue", { reason });

    return requestQuality(attempt, "fast");
  });

  return Promise.any([detailed, rescue]).catch(() => rescue);
}

function waitForRescue(attempt: SketchAttempt, detailed: Promise<SketchAnswer>): Promise<string> {
  const { provider, rescueDelayInMilliseconds } = attempt.request;

  return new Promise((resolve, reject) => {
    const timeoutId =
      provider === "gemini"
        ? setTimeout(
            () => resolve("slow"),
            rescueDelayInMilliseconds ?? RESCUE_DELAY_IN_MILLISECONDS,
          )
        : undefined;

    detailed.then(
      () => clearTimeout(timeoutId),
      (error: Error) => {
        clearTimeout(timeoutId);

        if (canSecondAttemptHelp(provider, error.message)) {
          resolve(error.message);
        } else {
          reject(error);
        }
      },
    );
  });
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
