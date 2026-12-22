import { SketchAnswerSchema } from "@ovr/contracts/sketch/schema";
import type { SketchAnswer } from "@ovr/contracts/sketch/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";

import { selectAnswerService } from "@ovr/live/provider/answer";
import { SKETCH_RESPONSE_NAME, SKETCH_RESPONSE_SCHEMA } from "@ovr/live/sketch/format";
import { buildSketchPrompt } from "@ovr/live/sketch/prompt";
import type { SketchRequest } from "@ovr/live/sketch/schema";

const SKETCH_TIMEOUT_IN_MILLISECONDS = 20_000;

export async function requestSketch(request: SketchRequest): Promise<SketchAnswer> {
  const logger = (request.logger ?? NOOP_LOGGER).withScope("sketch");
  const span = logger.span(
    "sketch.request",
    { provider: request.provider },
    request.parentSpanId ?? null,
  );

  try {
    const requestAnswer = selectAnswerService(request.provider);
    const answerText = await requestAnswer({
      fetch: request.fetch,
      apiKey: request.apiKey,
      prompt: buildSketchPrompt(request.subject),
      image: null,
      responseName: SKETCH_RESPONSE_NAME,
      responseSchema: SKETCH_RESPONSE_SCHEMA,
      timeoutInMilliseconds: SKETCH_TIMEOUT_IN_MILLISECONDS,
      logger,
      parentSpanId: span.spanId,
    });
    const answer = parseSketchAnswer(answerText);

    span.end({ strokeCount: answer.strokes.length });

    return answer;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Sketch request failed"));
    throw error;
  }
}

function parseSketchAnswer(answerText: string): SketchAnswer {
  try {
    return SketchAnswerSchema.parse(JSON.parse(answerText));
  } catch (error) {
    throw new Error("Sketch answer is malformed", { cause: error });
  }
}
