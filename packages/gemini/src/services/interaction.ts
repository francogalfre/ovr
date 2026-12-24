import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";
import type { Logger, Span } from "@ovr/observability/schema";

import type { JsonObject } from "@ovr/contracts/live/contract";
import { sendOnceMore } from "@ovr/contracts/live/retry";
import {
  GEMINI_INTERACTIONS_URL,
  GEMINI_LIVE_MODEL,
  GEMINI_LIVE_THINKING_LEVEL,
} from "@ovr/gemini/limits";
import type { GeminiInteractionsOptions } from "@ovr/gemini/options";
import { describeGeminiFailure } from "@ovr/gemini/services/failure";
import { InteractionResponseSchema } from "@ovr/gemini/services/schema";
import type { InteractionPost } from "@ovr/gemini/services/schema";

export async function createInteraction(
  apiKey: string,
  body: JsonObject,
  requestFetch: typeof fetch,
  signal: AbortSignal,
  logger?: Logger,
): Promise<string> {
  const log = (logger ?? NOOP_LOGGER).withScope("gemini");
  const post = { apiKey, body, requestFetch, signal };

  return sendOnceMore(() => attemptInteraction(post, log), { signal });
}

async function attemptInteraction(post: InteractionPost, log: Logger): Promise<string> {
  const span = log.span("gemini.interaction", { url: redactUrl(GEMINI_INTERACTIONS_URL) });

  try {
    const response = await postInteraction(post);
    const interactionId = await readInteractionId(response, span);

    span.end({ status: response.status, interactionId });

    return interactionId;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Gemini Live setup failed"));
    throw error;
  }
}

function postInteraction(request: InteractionPost): Promise<Response> {
  const { requestFetch } = request;

  return requestFetch(GEMINI_INTERACTIONS_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": request.apiKey,
    },
    body: JSON.stringify(request.body),
    signal: request.signal,
  });
}

async function readInteractionId(response: Response, span: Span): Promise<string> {
  if (!response.ok) {
    const failure = new Error(await describeGeminiFailure(response));

    span.fail(failure, { status: response.status });
    throw failure;
  }

  const responseBody: unknown = await response.json();
  const parsed = InteractionResponseSchema.safeParse(responseBody);

  if (!parsed.success) {
    const failure = new Error("Gemini Live returned an invalid interaction");

    span.fail(failure, { status: response.status });
    throw failure;
  }

  return parsed.data.id;
}

export function buildGeminiLiveInteractionRequest(options: GeminiInteractionsOptions): JsonObject {
  return {
    model: options.model ?? GEMINI_LIVE_MODEL,
    store: false,
    system_instruction: options.systemInstruction,
    tools: options.tools.map((tool) => ({
      type: "function",
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    })),
    generation_config: {
      thinking_level: GEMINI_LIVE_THINKING_LEVEL,
      speech_config: [{ voice: "Fola", language: options.language }],
    },
  };
}
