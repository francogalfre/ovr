import { z } from "zod";

import type { JsonObject } from "@ovr/contracts/live/contract";

export class FakeMediaStream {
  readonly id = "fake-stream";
  active = true;
  private readonly tracks: MediaStreamTrack[];

  constructor(stream?: MediaStream | MediaStreamTrack[]) {
    const tracks = stream === undefined ? [] : Array.isArray(stream) ? stream : stream.getTracks();
    this.tracks = [...tracks];
  }

  addTrack(track: MediaStreamTrack): void {
    this.tracks.push(track);
  }

  removeTrack(track: MediaStreamTrack): void {
    const index = this.tracks.indexOf(track);
    if (index >= 0) {
      this.tracks.splice(index, 1);
    }
  }

  getTracks(): MediaStreamTrack[] {
    return [...this.tracks];
  }

  clone(): FakeMediaStream {
    return new FakeMediaStream(this.tracks);
  }
}

export class FakeDataChannel extends EventTarget {
  readyState: RTCDataChannelState = "connecting";
  readonly sent: JsonObject[] = [];

  constructor(readonly label = "oai-events") {
    super();
  }

  send(data: string): void {
    if (this.readyState !== "open") {
      throw new Error("Data channel is not open");
    }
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

export class FakePeerConnection extends EventTarget {
  iceGatheringState: RTCIceGatheringState = "complete";
  connectionState: RTCPeerConnectionState = "new";
  localDescription: { sdp?: string } | null = null;
  readonly dataChannel = new FakeDataChannel();
  readonly tracks: MediaStreamTrack[] = [];
  shouldFailOffer = false;

  addTrack(track: MediaStreamTrack): void {
    this.tracks.push(track);
  }

  createDataChannel(): FakeDataChannel {
    return this.dataChannel;
  }

  async createOffer(): Promise<RTCSessionDescriptionInit> {
    if (this.shouldFailOffer) {
      throw new Error("Offer failed");
    }
    return { type: "offer", sdp: "offer-sdp" };
  }

  async setLocalDescription(description: RTCSessionDescriptionInit): Promise<void> {
    this.localDescription = { sdp: description.sdp ?? "" };
  }

  async setRemoteDescription(): Promise<void> {
    this.connectionState = "connected";
    this.dispatchEvent(new Event("connectionstatechange"));
    this.dataChannel.open();
  }

  fail(): void {
    this.connectionState = "failed";
    this.dispatchEvent(new Event("connectionstatechange"));
  }

  close(): void {
    this.connectionState = "closed";
    this.dispatchEvent(new Event("connectionstatechange"));
    this.dataChannel.close();
  }
}
