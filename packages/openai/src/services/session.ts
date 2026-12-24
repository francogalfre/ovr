import { redactUrl } from "@ovr/observability/redact";

import { sendOnceMore } from "@ovr/contracts/live/retry";
import { OPENAI_LIVE_SESSIONS_URL } from "@ovr/openai/limits";
import { OpenAISessionResponseSchema } from "@ovr/openai/schema";
import type { OpenAISessionRequest } from "@ovr/openai/schema";
import { describeOpenAIResponse } from "@ovr/openai/services/failure";

export async function createOpenAISession(request: OpenAISessionRequest): Promise<string> {
  return sendOnceMore(() => attemptSession(request), { signal: request.signal });
}

async function attemptSession(request: OpenAISessionRequest): Promise<string> {
  const span = request.logger.span("openai.session", {
    url: redactUrl(OPENAI_LIVE_SESSIONS_URL),
  });

  try {
    const response = await postSession(request);
    const answerSdp = await readAnswerSdp(response);

    span.end({ status: response.status });

    return answerSdp;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("OpenAI Live setup failed"));
    throw error;
  }
}

async function postSession(request: OpenAISessionRequest): Promise<Response> {
  const response = await fetchSession(request);

  if (!response.ok) {
    throw new Error(await describeOpenAIResponse(response));
  }

  return response;
}

async function fetchSession(request: OpenAISessionRequest): Promise<Response> {
  const init: RequestInit = {
    method: "POST",
    signal: request.signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${request.apiKey}`,
    },
    body: JSON.stringify({
      session: request.configuration,
      transport: { type: "webrtc", sdp: request.offerSdp },
    }),
  };

  try {
    return await request.fetch.call(globalThis, OPENAI_LIVE_SESSIONS_URL, init);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new TypeError("OpenAI Live did not answer (unreachable)", { cause: error });
    }

    throw error;
  }
}

async function readAnswerSdp(response: Response): Promise<string> {
  const parsed = OpenAISessionResponseSchema.safeParse(await response.json());

  if (!parsed.success) {
    throw new Error("OpenAI Live returned an invalid session");
  }

  return parsed.data.transport.sdp;
}
