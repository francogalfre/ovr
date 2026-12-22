import type { Provider } from "@ovr/contracts/provider/schema";
import {
  PHOTO_FIRST_ATTEMPT_TIMEOUT_IN_MILLISECONDS,
  PHOTO_SECOND_ATTEMPT_TIMEOUT_IN_MILLISECONDS,
} from "@ovr/live/photo/limits";
import { parsePhotoAnswer } from "@ovr/live/photo/answer";
import { PHOTO_RESPONSE_NAME, PHOTO_RESPONSE_SCHEMA } from "@ovr/live/photo/format";
import { buildPhotoPrompt } from "@ovr/live/photo/prompt";
import type { PhotoAttempt, PhotoAttemptSettings, PhotoReading } from "@ovr/live/photo/schema";
import { selectAnswerService } from "@ovr/live/provider/answer";

const FINAL_FAILURE_MARKERS = ["invalid_api_key", "rate_limited"];

const TIMEOUT_MARKER = "(timeout)";

export async function requestPhotoReading(attempt: PhotoAttempt): Promise<PhotoReading> {
  try {
    return await sendPhotoAttempt(attempt, {
      quality: "detailed",
      timeoutInMilliseconds: PHOTO_FIRST_ATTEMPT_TIMEOUT_IN_MILLISECONDS,
    });
  } catch (error) {
    if (error instanceof Error && isFinalFailure(error.message, attempt.request.provider)) {
      throw error;
    }

    attempt.logger.warn("photo.retry", { provider: attempt.request.provider });

    return sendPhotoAttempt(attempt, {
      quality: "fast",
      timeoutInMilliseconds: PHOTO_SECOND_ATTEMPT_TIMEOUT_IN_MILLISECONDS,
    });
  }
}

async function sendPhotoAttempt(
  { request, logger, parentSpanId }: PhotoAttempt,
  settings: PhotoAttemptSettings,
): Promise<PhotoReading> {
  const requestAnswer = selectAnswerService(request.provider);

  const answerText = await requestAnswer({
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

  return parsePhotoAnswer(answerText, request.language);
}

function isFinalFailure(message: string, provider: Provider): boolean {
  if (provider === "openai" && message.includes(TIMEOUT_MARKER)) {
    return true;
  }

  return FINAL_FAILURE_MARKERS.some((marker) => message.includes(marker));
}
