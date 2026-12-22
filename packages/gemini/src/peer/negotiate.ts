import { z } from "zod";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";
import type { Logger } from "@ovr/observability/schema";

import { GEMINI_INTERACTIONS_URL, GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS } from "@ovr/gemini/limits";

function waitForIceGathering(
  peerConnection: RTCPeerConnection,
  signal: AbortSignal,
): Promise<void> {
  if (peerConnection.iceGatheringState === "complete") {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => {
      cleanup();
      reject(new Error("Gemini Live WebRTC negotiation timed out"));
    }, GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS);

    function cleanup(): void {
      globalThis.clearTimeout(timeoutId);
      peerConnection.removeEventListener("icegatheringstatechange", handleIceGatheringChange);
      signal.removeEventListener("abort", handleAbort);
    }

    function handleIceGatheringChange(): void {
      if (peerConnection.iceGatheringState !== "complete") {
        return;
      }

      cleanup();
      resolve();
    }

    function handleAbort(): void {
      cleanup();
      reject(new Error("Gemini Live WebRTC negotiation was cancelled"));
    }

    peerConnection.addEventListener("icegatheringstatechange", handleIceGatheringChange);
    signal.addEventListener("abort", handleAbort, { once: true });
    if (signal.aborted) {
      handleAbort();
    }
  });
}

export async function negotiatePeerConnection(
  peerConnection: RTCPeerConnection,
  interactionId: string,
  apiKey: string,
  requestFetch: typeof fetch,
  signal: AbortSignal,
  logger?: Logger,
): Promise<void> {
  const log = (logger ?? NOOP_LOGGER).withScope("gemini");
  const url = `${GEMINI_INTERACTIONS_URL}/${encodeURIComponent(interactionId)}:webrtc`;
  const span = log.span("gemini.webrtc", {
    interactionId,
    url: redactUrl(url),
  });

  try {
    const offer = await peerConnection.createOffer();
    if (signal.aborted) {
      throw new Error("Gemini Live WebRTC negotiation was cancelled");
    }

    await peerConnection.setLocalDescription(offer);
    await waitForIceGathering(peerConnection, signal);

    const offerSdp = peerConnection.localDescription?.sdp;
    if (offerSdp === undefined) {
      throw new Error("Gemini Live could not create a WebRTC offer");
    }

    const response = await requestFetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({ offer_sdp: offerSdp }),
      signal,
    });

    if (!response.ok) {
      const failure = new Error(`Gemini Live WebRTC connection failed (${response.status})`);

      span.fail(failure, { status: response.status });
      throw failure;
    }

    const responseBody: unknown = await response.json();
    const parsed = z.object({ answer_sdp: z.string().min(1) }).safeParse(responseBody);
    if (!parsed.success) {
      const failure = new Error("Gemini Live returned an invalid WebRTC answer");

      span.fail(failure, { status: response.status });
      throw failure;
    }

    await peerConnection.setRemoteDescription({
      type: "answer",
      sdp: parsed.data.answer_sdp,
    });
    span.end({ status: response.status, interactionId });
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Gemini Live WebRTC negotiation failed"));
    throw error;
  }
}
