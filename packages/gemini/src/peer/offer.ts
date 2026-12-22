import { GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS } from "@ovr/gemini/limits";
import type { IceGathering, Settle } from "@ovr/gemini/peer/schema";
import { waitForSettlement } from "@ovr/gemini/peer/wait";

export async function createOfferSdp(
  peerConnection: RTCPeerConnection,
  signal: AbortSignal,
): Promise<string> {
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

  return offerSdp;
}

function waitForIceGathering(
  peerConnection: RTCPeerConnection,
  signal: AbortSignal,
): Promise<void> {
  if (peerConnection.iceGatheringState === "complete") {
    return Promise.resolve();
  }

  return waitForSettlement({
    timeoutInMilliseconds: GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: "Gemini Live WebRTC negotiation timed out",
    subscribe: (settle, listenerSignal) =>
      listenForIceGathering({ peerConnection, signal }, settle, listenerSignal),
  });
}

function listenForIceGathering(
  gathering: IceGathering,
  settle: Settle,
  listenerSignal: AbortSignal,
): void {
  const { peerConnection, signal } = gathering;

  function handleAbort(): void {
    settle(new Error("Gemini Live WebRTC negotiation was cancelled"));
  }

  function handleIceGatheringChange(): void {
    if (peerConnection.iceGatheringState === "complete") {
      settle(null);
    }
  }

  peerConnection.addEventListener("icegatheringstatechange", handleIceGatheringChange, {
    signal: listenerSignal,
  });
  signal.addEventListener("abort", handleAbort, { once: true, signal: listenerSignal });

  if (signal.aborted) {
    handleAbort();
  }
}
