import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger } from "@ovr/observability/schema";

import { parseCheckAnswer } from "@ovr/live/check/answer";
import { CHECK_RESPONSE_NAME, CHECK_RESPONSE_SCHEMA } from "@ovr/live/check/format";
import { CHECK_TIMEOUT_IN_MILLISECONDS } from "@ovr/live/check/limits";
import { buildCheckPrompt } from "@ovr/live/check/prompt";
import { describeCheckFailure } from "@ovr/live/check/reason";
import type { StepCheck, StepCheckRequest } from "@ovr/live/check/schema";
import { selectAnswerService } from "@ovr/live/provider/answer";

export async function requestStepCheck(request: StepCheckRequest): Promise<StepCheck> {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("check");
  const span = logger.span("check.request", { provider: request.provider });

  try {
    const answerText = await requestBeforeDeadline(request, logger, span.spanId);
    const check = parseCheckAnswer(answerText, request.errors);

    span.end({ decision: check.decision });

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
): Promise<string> {
  const timeoutInMilliseconds = request.timeoutInMilliseconds ?? CHECK_TIMEOUT_IN_MILLISECONDS;
  const deadline = Promise.withResolvers<never>();
  const timeoutId = globalThis.setTimeout(
    () => deadline.reject(new Error("Step check request failed (timeout)")),
    timeoutInMilliseconds,
  );
  const requestAnswer = selectAnswerService(request.provider);
  const answer = requestAnswer({
    quality: "fast",
    fetch: request.fetch,
    apiKey: request.apiKey,
    prompt: buildCheckPrompt(request),
    image: request.image,
    responseName: CHECK_RESPONSE_NAME,
    responseSchema: CHECK_RESPONSE_SCHEMA,
    timeoutInMilliseconds,
    logger,
    parentSpanId,
  });

  return Promise.race([answer, deadline.promise]).finally(() => globalThis.clearTimeout(timeoutId));
}
