import { z } from "zod";

import type { JsonObject } from "@ovr/contracts/live/contract";

export class FakeMediaStream {
  constructor(readonly tracks: MediaStreamTrack[] = []) {}
}

export class FakeDataChannel extends EventTarget {
  readyState: RTCDataChannelState = "connecting";
  readonly sent: JsonObject[] = [];

  send(data: string): void {
    this.sent.push(z.record(z.string(), z.json()).parse(JSON.parse(data)));
  }

  open(): void {
    this.readyState = "open";
    this.dispatchEvent(new Event("open"));
  }

  receive(event: JsonObject): void {
    this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(event) }));
  }

  close(): void {
    if (this.readyState === "closed") {
      return;
    }

    this.readyState = "closed";
    this.dispatchEvent(new Event("close"));
  }
}

export class FakeSender {
  readonly replaced: (MediaStreamTrack | null)[] = [];

  async replaceTrack(track: MediaStreamTrack | null): Promise<void> {
    this.replaced.push(track);
  }
}

export class FakePeerConnection extends EventTarget {
  iceGatheringState: RTCIceGatheringState = "complete";
  connectionState: RTCPeerConnectionState = "new";
  localDescription: { sdp: string } | null = null;
  readonly dataChannel = new FakeDataChannel();
  readonly cameraSender = new FakeSender();
  readonly tracks: MediaStreamTrack[] = [];
  readonly steps: string[] = [];
  isClosed = false;

  addTrack(track: MediaStreamTrack): void {
    this.tracks.push(track);
  }

  addTransceiver(kind: string, init: RTCRtpTransceiverInit) {
    this.steps.push(`transceiver:${kind}:${init.direction}`);

    return { sender: this.cameraSender };
  }

  createDataChannel(): FakeDataChannel {
    return this.dataChannel;
  }

  async createOffer(): Promise<RTCSessionDescriptionInit> {
    this.steps.push("offer");

    return { type: "offer", sdp: "offer-sdp" };
  }

  async setLocalDescription(description: RTCSessionDescriptionInit): Promise<void> {
    this.localDescription = { sdp: description.sdp ?? "" };
  }

  async setRemoteDescription(): Promise<void> {
    this.steps.push("answer");
    this.dataChannel.open();
  }

  receiveAudio(): void {
    const stream = new FakeMediaStream();

    this.dispatchEvent(Object.assign(new Event("track"), { streams: [stream] }));
  }

  fail(): void {
    this.connectionState = "failed";
    this.dispatchEvent(new Event("connectionstatechange"));
  }

  close(): void {
    this.isClosed = true;
    this.dataChannel.close();
  }
}
