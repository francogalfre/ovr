import { z } from "zod";

import type { JsonObject } from "@ovr/contracts/live/contract";

export type FakePeerOptions = {
  shouldFailOffer?: boolean;
  autoOpen?: boolean;
  serverInitiatedEventChannel?: boolean;
};

export class FakeMediaStream {
  readonly id = "fake-stream";
  active = true;
  private readonly tracks: MediaStreamTrack[];

  constructor(stream?: MediaStream | MediaStreamTrack[]) {
    this.tracks = stream === undefined ? [] : Array.isArray(stream) ? stream : stream.getTracks();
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

  getAudioTracks(): MediaStreamTrack[] {
    return this.tracks.filter((track) => track.kind === "audio");
  }

  getVideoTracks(): MediaStreamTrack[] {
    return this.tracks.filter((track) => track.kind === "video");
  }

  getTracks(): MediaStreamTrack[] {
    return [...this.tracks];
  }

  getTrackById(id: string): MediaStreamTrack | null {
    return this.tracks.find((track) => track.id === id) ?? null;
  }

  clone(): FakeMediaStream {
    return new FakeMediaStream(this.tracks);
  }
}

export class FakeDataChannel extends EventTarget {
  readyState: RTCDataChannelState = "connecting";
  readonly sent: JsonObject[] = [];

  constructor(readonly label = "events") {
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

  receiveBinary(event: JsonObject): void {
    const bytes = new TextEncoder().encode(JSON.stringify(event));
    this.dispatchEvent(new MessageEvent("message", { data: bytes.buffer }));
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
  readonly remoteDataChannel = new FakeDataChannel();
  readonly audioTracks: MediaStreamTrack[] = [];
  readonly shouldFailOffer: boolean;
  private readonly autoOpen: boolean;
  private readonly serverInitiatedEventChannel: boolean;

  constructor(options: FakePeerOptions = {}) {
    super();
    this.shouldFailOffer = options.shouldFailOffer ?? false;
    this.autoOpen = options.autoOpen ?? true;
    this.serverInitiatedEventChannel = options.serverInitiatedEventChannel ?? false;
  }

  addTrack(track: MediaStreamTrack): void {
    this.audioTracks.push(track);
  }

  createDataChannel(label: string): FakeDataChannel {
    if (this.dataChannel.label !== label) {
      return new FakeDataChannel(label);
    }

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
    if (this.serverInitiatedEventChannel) {
      const event = new Event("datachannel");
      Object.defineProperty(event, "channel", { value: this.remoteDataChannel });
      this.dispatchEvent(event);
      this.remoteDataChannel.open();
    }

    if (this.autoOpen) {
      this.dataChannel.open();
    }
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

export class FakeVideoFrames {
  readonly tracks: Array<MediaStreamTrack | null> = [];
  closed = false;

  setTrack(track: MediaStreamTrack | null): void {
    this.tracks.push(track);
  }

  close(): void {
    this.closed = true;
  }
}
