import { z } from "zod";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import { redactUrl } from "@ovr/observability/redact";
import type { Logger } from "@ovr/observability/schema";

import type { JsonObject } from "@ovr/contracts/live/contract";

const GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
export const GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS = 30_000;
const GEMINI_DETACH_TIMEOUT_IN_MILLISECONDS = 2_000;
const InteractionResponseSchema = z.object({ id: z.string().min(1) });

export function waitForChannelOpen(channel: RTCDataChannel, signal: AbortSignal): Promise<void> {
  if (channel.readyState === "open") {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => {
      cleanup();
      reject(new Error("Gemini Live event channel timed out"));
    }, GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS);

    function cleanup(): void {
      globalThis.clearTimeout(timeoutId);
      channel.removeEventListener("open", handleOpen);
      channel.removeEventListener("error", handleError);
      channel.removeEventListener("close", handleClose);
      signal.removeEventListener("abort", handleAbort);
    }

    function handleOpen(): void {
      cleanup();
      resolve();
    }

    function handleError(): void {
      cleanup();
      reject(new Error("Gemini Live event channel failed"));
    }

    function handleClose(): void {
      cleanup();
      reject(new Error("Gemini Live event channel closed before opening"));
    }

    function handleAbort(): void {
      cleanup();
      reject(new Error("Gemini Live setup was cancelled"));
    }

    channel.addEventListener("open", handleOpen, { once: true });
    channel.addEventListener("error", handleError, { once: true });
    channel.addEventListener("close", handleClose, { once: true });
    signal.addEventListener("abort", handleAbort, { once: true });
    if (signal.aborted) {
      handleAbort();
    }
  });
}

export function waitForChannelClose(channel: RTCDataChannel): Promise<boolean> {
  if (channel.readyState === "closed") {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const timeoutId = globalThis.setTimeout(() => {
      cleanup();
      resolve(false);
    }, GEMINI_DETACH_TIMEOUT_IN_MILLISECONDS);

    function cleanup(): void {
      globalThis.clearTimeout(timeoutId);
      channel.removeEventListener("close", handleClose);
    }

    function handleClose(): void {
      cleanup();
      resolve(true);
    }

    channel.addEventListener("close", handleClose, { once: true });
  });
}

export async function createInteraction(
  apiKey: string,
  body: JsonObject,
  requestFetch: typeof fetch,
  signal: AbortSignal,
  logger?: Logger,
): Promise<string> {
  const log = (logger ?? NOOP_LOGGER).withScope("gemini");
  const span = log.span("gemini.interaction", { url: redactUrl(GEMINI_INTERACTIONS_URL) });

  try {
    const response = await requestFetch(GEMINI_INTERACTIONS_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      const failure = new Error(`Gemini Live setup failed (${response.status})`);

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

    span.end({ status: response.status, interactionId: parsed.data.id });

    return parsed.data.id;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Gemini Live setup failed"));
    throw error;
  }
}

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
