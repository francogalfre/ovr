import { EvaluationEnvelopeSchema } from "@evaluation/pointing/schema";
import type {
  EvaluationEnvelope,
  GeminiEvaluationAnswer,
  GeminiEvaluationRequest,
} from "@evaluation/pointing/schema";

const GEMINI_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

const GEMINI_IMAGE_MIME_TYPE = "image/jpeg";

const EVALUATION_RESPONSE_JSON_SCHEMA = {
  type: "array",
  items: {
    type: "object",
    properties: {
      label: { type: "string" },
      point: {
        type: "array",
        items: { type: "number" },
        minItems: 2,
        maxItems: 2,
      },
      box: {
        type: "array",
        items: { type: "number" },
        minItems: 4,
        maxItems: 4,
      },
    },
    required: ["label", "point", "box"],
  },
};

export async function requestEvaluationAnswer(
  request: GeminiEvaluationRequest,
): Promise<GeminiEvaluationAnswer> {
  const url = buildGeminiUrl(request.model);
  const body = buildGeminiBody(request);
  let response: Response;

  try {
    response = await request.fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": request.apiKey,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Gemini evaluation request failed");
  }

  if (!response.ok) {
    throw new Error(`Gemini evaluation request failed with status ${response.status}`);
  }

  const envelope = await readEnvelope(response);
  const rawText = extractAnswerText(envelope);

  return {
    rawText,
    promptTokenCount: envelope.usageMetadata?.promptTokenCount ?? 0,
    candidatesTokenCount: envelope.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

function buildGeminiUrl(model: string): string {
  return `${GEMINI_API_BASE_URL}/${model}:generateContent`;
}

function buildGeminiBody(request: GeminiEvaluationRequest) {
  return {
    contents: [
      {
        parts: [
          { text: request.prompt },
          { inlineData: { mimeType: GEMINI_IMAGE_MIME_TYPE, data: request.image } },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: EVALUATION_RESPONSE_JSON_SCHEMA,
    },
  };
}

async function readEnvelope(response: Response): Promise<EvaluationEnvelope> {
  try {
    return EvaluationEnvelopeSchema.parse(await response.json());
  } catch {
    throw new Error("Gemini evaluation response is malformed");
  }
}

function extractAnswerText(envelope: EvaluationEnvelope): string {
  const parts = envelope.candidates.flatMap((candidate) => candidate.content?.parts ?? []);
  const answerText = parts.map((part) => part.text ?? "").join("");

  if (answerText.trim().length === 0) {
    throw new Error("Gemini evaluation response has no answer");
  }

  return answerText;
}
