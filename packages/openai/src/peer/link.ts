import { OPENAI_LIVE_EVENT_CHANNEL_LABEL } from "@ovr/openai/limits";
import type { PeerLink, PeerLinkRequest } from "@ovr/openai/peer/schema";

export function createPeerLink(request: PeerLinkRequest): PeerLink {
  const peer = request.createPeerConnection();

  peer.addTrack(request.microphone, new MediaStream([request.microphone]));
  const cameraSender = peer.addTransceiver("video", { direction: "sendonly" }).sender;
  const channel = peer.createDataChannel(OPENAI_LIVE_EVENT_CHANNEL_LABEL);

  return { peer, channel, cameraSender };
}

export function closePeerLink(link: PeerLink): void {
  link.channel.close();
  link.peer.close();
}
