import { OPENAI_ICE_GATHERING_TIMEOUT_IN_MILLISECONDS } from "@ovr/openai/limits";

export async function createOfferSdp(peer: RTCPeerConnection): Promise<string> {
  const offer = await peer.createOffer();
  await peer.setLocalDescription(offer);
  await waitForIceGathering(peer);
  const offerSdp = peer.localDescription?.sdp;

  if (offerSdp === undefined) {
    throw new Error("OpenAI Live could not create a WebRTC offer");
  }

  return offerSdp;
}

function waitForIceGathering(peer: RTCPeerConnection): Promise<void> {
  if (peer.iceGatheringState === "complete") {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => {
      peer.removeEventListener("icegatheringstatechange", handleChange);
      reject(new Error("OpenAI Live WebRTC negotiation timed out"));
    }, OPENAI_ICE_GATHERING_TIMEOUT_IN_MILLISECONDS);

    function handleChange(): void {
      if (peer.iceGatheringState !== "complete") {
        return;
      }

      globalThis.clearTimeout(timeoutId);
      peer.removeEventListener("icegatheringstatechange", handleChange);
      resolve();
    }

    peer.addEventListener("icegatheringstatechange", handleChange);
  });
}
