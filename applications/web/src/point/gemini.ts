import { GeminiEnvelopeSchema } from "@/point/schema";
import type { GeminiRequest, GeminiEnvelope } from "@/point/schema";

const GEMINI_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

const GEMINI_IMAGE_MIME_TYPE = "image/jpeg";

const POINT_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    found: {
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
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
        required: ["label", "point", "box", "confidence"],
      },
    },
  },
  required: ["found"],
};

export async function requestGeminiAnswer(request: GeminiRequest): Promise<string> {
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
    throw new Error("Gemini pointing request failed");
  }

  if (!response.ok) {
    throw new Error(`Gemini pointing request failed with status ${response.status}`);
  }

  const envelope = await readEnvelope(response);

  return extractAnswerText(envelope);
}

function buildGeminiUrl(model: string): string {
  return `${GEMINI_API_BASE_URL}/${model}:generateContent`;
}

function buildGeminiBody(request: GeminiRequest) {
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
      responseJsonSchema: POINT_RESPONSE_JSON_SCHEMA,
    },
  };
}

async function readEnvelope(response: Response): Promise<GeminiEnvelope> {
  try {
    return GeminiEnvelopeSchema.parse(await response.json());
  } catch {
    throw new Error("Gemini pointing response is malformed");
  }
}

function extractAnswerText(envelope: GeminiEnvelope): string {
  const parts = envelope.candidates.flatMap((candidate) => candidate.content?.parts ?? []);
  const answerText = parts.map((part) => part.text ?? "").join("");

  if (answerText.trim().length === 0) {
    throw new Error("Gemini pointing response has no answer");
  }

  return answerText;
}
