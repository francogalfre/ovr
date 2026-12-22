import {
  PHOTO_FIRST_ATTEMPT_TIMEOUT_IN_MILLISECONDS,
  PHOTO_SECOND_ATTEMPT_TIMEOUT_IN_MILLISECONDS,
} from "@ovr/live/photo/limits";
import { PHOTO_RESPONSE_NAME, PHOTO_RESPONSE_SCHEMA } from "@ovr/live/photo/format";
import { buildPhotoPrompt } from "@ovr/live/photo/prompt";
import type { PhotoAttempt, PhotoAttemptSettings } from "@ovr/live/photo/schema";
import { selectAnswerService } from "@ovr/live/provider/answer";

const FINAL_FAILURE_MARKERS = ["invalid_api_key", "rate_limited"];

export async function requestPhotoAnswer(attempt: PhotoAttempt): Promise<string> {
  try {
    return await sendPhotoAttempt(attempt, {
      quality: "detailed",
      timeoutInMilliseconds: PHOTO_FIRST_ATTEMPT_TIMEOUT_IN_MILLISECONDS,
    });
  } catch (error) {
    if (error instanceof Error && isFinalFailure(error.message)) {
      throw error;
    }

    attempt.logger.warn("photo.retry", { provider: attempt.request.provider });

    return sendPhotoAttempt(attempt, {
      quality: "fast",
      timeoutInMilliseconds: PHOTO_SECOND_ATTEMPT_TIMEOUT_IN_MILLISECONDS,
    });
  }
}

function sendPhotoAttempt(
  { request, logger, parentSpanId }: PhotoAttempt,
  settings: PhotoAttemptSettings,
): Promise<string> {
  const requestAnswer = selectAnswerService(request.provider);

  return requestAnswer({
    ...settings,
    fetch: request.fetch,
    apiKey: request.apiKey,
    prompt: buildPhotoPrompt(request),
    image: request.image,
    responseName: PHOTO_RESPONSE_NAME,
    responseSchema: PHOTO_RESPONSE_SCHEMA,
    logger,
    parentSpanId,
  });
}

function isFinalFailure(message: string): boolean {
  return FINAL_FAILURE_MARKERS.some((marker) => message.includes(marker));
}
