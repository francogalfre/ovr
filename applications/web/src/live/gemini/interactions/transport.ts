import { z } from "zod";

import type { JsonObject } from "@/live/contract";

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
): Promise<string> {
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
    throw new Error(`Gemini Live setup failed (${response.status})`);
  }

  const responseBody: unknown = await response.json();
  const parsed = InteractionResponseSchema.safeParse(responseBody);
  if (!parsed.success) {
    throw new Error("Gemini Live returned an invalid interaction");
  }

  return parsed.data.id;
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
): Promise<void> {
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

  const response = await requestFetch(
    `${GEMINI_INTERACTIONS_URL}/${encodeURIComponent(interactionId)}:webrtc`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({ offer_sdp: offerSdp }),
      signal,
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini Live WebRTC connection failed (${response.status})`);
  }

  const responseBody: unknown = await response.json();
  const parsed = z.object({ answer_sdp: z.string().min(1) }).safeParse(responseBody);
  if (!parsed.success) {
    throw new Error("Gemini Live returned an invalid WebRTC answer");
  }

  await peerConnection.setRemoteDescription({
    type: "answer",
    sdp: parsed.data.answer_sdp,
  });
}
