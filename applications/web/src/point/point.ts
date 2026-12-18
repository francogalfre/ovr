import { keepRequestedLabels, parseModelAnswer } from "@/point/answer";
import { requestGeminiAnswer } from "@/point/gemini";
import { POINTING_MODEL_ID } from "@/point/model";
import { buildPointPrompt, buildScenePrompt } from "@/point/prompt";
import { PointInputSchema, SceneInputSchema } from "@/point/schema";
import type { PointRequest, PointResponse, SceneRequest } from "@/point/schema";

export async function findPoints(request: PointRequest): Promise<PointResponse> {
  const input = PointInputSchema.parse({
    apiKey: request.apiKey,
    image: request.image,
    labels: request.labels,
  });

  const answerText = await requestGeminiAnswer({
    fetch: request.fetch,
    apiKey: input.apiKey,
    model: POINTING_MODEL_ID,
    image: input.image,
    prompt: buildPointPrompt(input.labels),
  });

  const response = parseModelAnswer(answerText);

  return keepRequestedLabels(response, input.labels);
}

export async function scanScene(request: SceneRequest): Promise<PointResponse> {
  const input = SceneInputSchema.parse({
    apiKey: request.apiKey,
    image: request.image,
  });

  const answerText = await requestGeminiAnswer({
    fetch: request.fetch,
    apiKey: input.apiKey,
    model: POINTING_MODEL_ID,
    image: input.image,
    prompt: buildScenePrompt(),
  });

  return parseModelAnswer(answerText);
}
