import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";
import type { Logger } from "@ovr/observability/schema";

import { OpenAISessionResponseSchema } from "@ovr/openai/live/schema";
import type { OpenAISessionResponse } from "@ovr/openai/live/schema";
import {
  OPENAI_LIVE_MODEL,
  OPENAI_LIVE_SESSIONS_URL,
  OPENAI_RESPONSES_MODEL,
} from "@ovr/openai/live/limits";
import type { OpenAIInteractionsOptions } from "@ovr/openai/live/options";

export async function createOpenAISession(
  apiKey: string,
  offerSdp: string,
  requestFetch: typeof fetch,
  options: OpenAIInteractionsOptions,
  logger?: Logger,
): Promise<OpenAISessionResponse> {
  const log = (logger ?? NOOP_LOGGER).withScope("openai");
  const span = log.span("openai.session", { url: redactUrl(OPENAI_LIVE_SESSIONS_URL) });
  const body = {
    session: {
      model: options.model ?? OPENAI_LIVE_MODEL,
      instructions: options.systemInstruction,
      delegation: {
        type: "responses",
        responses: {
          model: OPENAI_RESPONSES_MODEL,
          tools: options.tools.map((tool) => ({
            type: "function",
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters,
          })),
        },
      },
    },
    transport: { type: "webrtc", sdp: offerSdp },
  };

  try {
    const response = await requestFetch(OPENAI_LIVE_SESSIONS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const failure = new Error(`OpenAI Live setup failed (${response.status})`);
      span.fail(failure, { status: response.status });
      throw failure;
    }

    const parsed = OpenAISessionResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      const failure = new Error("OpenAI Live returned an invalid session");
      span.fail(failure, { status: response.status });
      throw failure;
    }

    span.end({ status: response.status, sessionId: parsed.data.session?.id ?? null });
    return parsed.data;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("OpenAI Live setup failed"));
    throw error;
  }
}
