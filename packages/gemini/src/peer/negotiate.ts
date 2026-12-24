import { redactUrl } from "@ovr/observability/redact";
import type { Span } from "@ovr/observability/schema";

import { sendOnceMore } from "@ovr/contracts/live/retry";
import { GEMINI_INTERACTIONS_URL } from "@ovr/gemini/limits";
import { createOfferSdp } from "@ovr/gemini/peer/offer";
import { AnswerResponseSchema } from "@ovr/gemini/peer/schema";
import type {
  AnswerRequest,
  NegotiationRequest,
  SessionDescriptionAnswer,
} from "@ovr/gemini/peer/schema";

export async function negotiatePeerConnection(request: NegotiationRequest): Promise<void> {
  const { interactionId, peerConnection } = request;
  const url = `${GEMINI_INTERACTIONS_URL}/${encodeURIComponent(interactionId)}:webrtc`;
  const span = request.logger.span("gemini.webrtc", { interactionId, url: redactUrl(url) });

  try {
    const offerSdp = await createOfferSdp(peerConnection, request.signal);
    const answer = await sendOnceMore(() => requestAnswer(request, { url, offerSdp, span }), {
      signal: request.signal,
    });

    await peerConnection.setRemoteDescription({ type: "answer", sdp: answer.sdp });
    span.end({ status: answer.status, interactionId });
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Gemini Live WebRTC negotiation failed"));
    throw error;
  }
}

async function requestAnswer(
  negotiation: NegotiationRequest,
  request: AnswerRequest,
): Promise<SessionDescriptionAnswer> {
  const { requestFetch } = negotiation;
  const response = await requestFetch(request.url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": negotiation.apiKey,
    },
    body: JSON.stringify({ offer_sdp: request.offerSdp }),
    signal: negotiation.signal,
  });

  if (!response.ok) {
    const message = `Gemini Live WebRTC connection failed (${response.status})`;

    throw failAnswer(request.span, response.status, message);
  }

  return readAnswer(response, request.span);
}

async function readAnswer(response: Response, span: Span): Promise<SessionDescriptionAnswer> {
  const responseBody: unknown = await response.json();
  const parsed = AnswerResponseSchema.safeParse(responseBody);

  if (!parsed.success) {
    throw failAnswer(span, response.status, "Gemini Live returned an invalid WebRTC answer");
  }

  return { sdp: parsed.data.answer_sdp, status: response.status };
}

function failAnswer(span: Span, status: number, message: string): Error {
  const failure = new Error(message);

  span.diagnostic("gemini.webrtc.attempt", { status, message });

  return failure;
}
