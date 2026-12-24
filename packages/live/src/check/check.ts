import type { AnswerQuality } from "@ovr/contracts/answer/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger } from "@ovr/observability/schema";

import { parseCheckAnswer } from "@ovr/live/check/answer";
import { CHECK_RESPONSE_NAME, CHECK_RESPONSE_SCHEMA } from "@ovr/live/check/format";
import { CHECK_TIMEOUT_IN_MILLISECONDS } from "@ovr/live/check/limits";
import { buildCheckPrompt } from "@ovr/live/check/prompt";
import { describeCheckFailure } from "@ovr/live/check/reason";
import type {
  CheckAsked,
  CheckedAnswer,
  StepCheck,
  StepCheckRequest,
} from "@ovr/live/check/schema";
import { selectAnswerService } from "@ovr/live/provider/answer";
import { settleBeforeDeadline } from "@ovr/live/provider/deadline";

export async function requestStepCheck(request: StepCheckRequest): Promise<StepCheck> {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("check");
  const span = logger.span("check.request", { provider: request.provider });

  try {
    const { check, ...race } = await requestBeforeDeadline(request, logger, span.spanId);

    span.end({ decision: check.decision, ...race });

    return check;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error("Step check request failed");

    span.fail(failure);

    return {
      decision: "uncertain",
      explanation: "",
      reason: describeCheckFailure(failure.message),
    };
  }
}

async function requestBeforeDeadline(
  request: StepCheckRequest,
  logger: Logger,
  parentSpanId: string | null,
): Promise<CheckedAnswer> {
  const timeoutInMilliseconds = request.timeoutInMilliseconds ?? CHECK_TIMEOUT_IN_MILLISECONDS;
  const attempt = (quality: AnswerQuality, signal?: AbortSignal): Promise<StepCheck> =>
    askCheck(request, { quality, signal, timeoutInMilliseconds, logger, parentSpanId });

  return settleBeforeDeadline({
    answer: raceCheck(request, attempt),
    timeoutInMilliseconds,
    timeoutMessage: "Step check request failed (timeout)",
  });
}

async function raceCheck(
  request: StepCheckRequest,
  attempt: (quality: AnswerQuality, signal?: AbortSignal) => Promise<StepCheck>,
): Promise<CheckedAnswer> {
  if (request.provider === "openai") {
    return { check: await attempt("fast") };
  }

  const race = request.race ?? (await import("@ovr/live/point/race")).sharedPointingRace;
  const { answer, ...outcome } = await race({ apiKey: request.apiKey, attempt });

  return { check: answer, ...outcome };
}

async function askCheck(request: StepCheckRequest, asked: CheckAsked): Promise<StepCheck> {
  const requestAnswer = selectAnswerService(request.provider);
  const answerText = await requestAnswer({
    quality: asked.quality,
    signal: asked.signal,
    fetch: request.fetch,
    apiKey: request.apiKey,
    prompt: buildCheckPrompt(request),
    image: request.image,
    responseName: CHECK_RESPONSE_NAME,
    responseSchema: CHECK_RESPONSE_SCHEMA,
    timeoutInMilliseconds: asked.timeoutInMilliseconds,
    logger: asked.logger,
    parentSpanId: asked.parentSpanId,
  });

  return parseCheckAnswer(answerText, request.errors);
}
