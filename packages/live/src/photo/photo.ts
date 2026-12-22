import { NOOP_LOGGER } from "@ovr/observability/logger";

import { parsePhotoAnswer } from "@ovr/live/photo/answer";
import { requestPhotoAnswer } from "@ovr/live/photo/attempt";
import { describePhotoFailure } from "@ovr/live/photo/failure";
import { PHOTO_TIMEOUT_IN_MILLISECONDS } from "@ovr/live/photo/limits";
import type { PhotoReading, PhotoRequest } from "@ovr/live/photo/schema";
import { settleBeforeDeadline } from "@ovr/live/provider/deadline";

export async function requestPhotoGuide(request: PhotoRequest): Promise<PhotoReading> {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("photo");
  const span = logger.span("photo.request", { provider: request.provider });

  try {
    const answerText = await settleBeforeDeadline({
      answer: requestPhotoAnswer({ request, logger, parentSpanId: span.spanId }),
      timeoutInMilliseconds: request.timeoutInMilliseconds ?? PHOTO_TIMEOUT_IN_MILLISECONDS,
      timeoutMessage: "Photo request failed (timeout)",
    });
    const reading = parsePhotoAnswer(answerText, request.language);

    span.end({ outcome: reading.outcome });

    return reading;
  } catch (error) {
    const failure = error instanceof Error ? error : new Error("Photo request failed");

    span.fail(failure);

    return describePhotoFailure(failure.message);
  }
}
