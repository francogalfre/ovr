import { afterAll, beforeAll } from "bun:test";
import { z } from "zod";

import type { JsonObject, LiveUsage } from "@/live/contract";
import { createGeminiLiveSession } from "@/live/gemini/session";

import { createFakeTrack } from "@tests/live/track";

type FakePeerOptions = {
  shouldFailOffer?: boolean;
  autoOpen?: boolean;
};

class FakeMediaStream {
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

class FakeDataChannel extends EventTarget {
  readyState: RTCDataChannelState = "connecting";
  readonly sent: JsonObject[] = [];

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

class FakePeerConnection extends EventTarget {
  iceGatheringState: RTCIceGatheringState = "complete";
  connectionState: RTCPeerConnectionState = "new";
  localDescription: { sdp?: string } | null = null;
  readonly dataChannel = new FakeDataChannel();
  readonly audioTracks: MediaStreamTrack[] = [];
  readonly shouldFailOffer: boolean;
  private readonly autoOpen: boolean;

  constructor(options: FakePeerOptions = {}) {
    super();
    this.shouldFailOffer = options.shouldFailOffer ?? false;
    this.autoOpen = options.autoOpen ?? true;
  }

  addTrack(track: MediaStreamTrack): void {
    this.audioTracks.push(track);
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

class FakeVideoFrames {
  readonly tracks: Array<MediaStreamTrack | null> = [];
  closed = false;

  setTrack(track: MediaStreamTrack | null): void {
    this.tracks.push(track);
  }

  close(): void {
    this.closed = true;
  }
}

const originalMediaStreamDescriptor = Object.getOwnPropertyDescriptor(globalThis, "MediaStream");
const originalPeerConnectionDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  "RTCPeerConnection",
);
const originalFetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, "fetch");
let activePeers: FakePeerConnection[] = [];
let createPeerOptions: (index: number) => FakePeerOptions = () => ({});

class FakeRTCPeerConnection extends FakePeerConnection {
  constructor() {
    const index = activePeers.length;
    super(createPeerOptions(index));
    activePeers.push(this);
  }
}

beforeAll(() => {
  Object.defineProperty(globalThis, "MediaStream", {
    value: FakeMediaStream,
    configurable: true,
  });
  Object.defineProperty(globalThis, "RTCPeerConnection", {
    value: FakeRTCPeerConnection,
    configurable: true,
  });
});

afterAll(() => {
  restoreGlobal("MediaStream", originalMediaStreamDescriptor);
  restoreGlobal("RTCPeerConnection", originalPeerConnectionDescriptor);
  restoreGlobal("fetch", originalFetchDescriptor);
});

function restoreGlobal(name: string, descriptor: PropertyDescriptor | undefined): void {
  if (descriptor === undefined) {
    Reflect.deleteProperty(globalThis, name);
  } else {
    Object.defineProperty(globalThis, name, descriptor);
  }
}

export function createHarness(
  options: {
    shouldFailOffer?: boolean;
    delayFirstChannel?: boolean;
    delaySecondChannel?: boolean;
    deferInteraction?: boolean;
  } = {},
) {
  const requests: Array<{ url: string; init: RequestInit | undefined }> = [];
  const peers: FakePeerConnection[] = [];
  const videoFrames: FakeVideoFrames[] = [];
  const transcripts: Array<{ source: "user" | "model"; text: string }> = [];
  const calls: Array<{ callId: string; name: string; arguments: JsonObject }> = [];
  const usages: LiveUsage[] = [];
  const errors: string[] = [];
  let closedCount = 0;
  activePeers = peers;
  createPeerOptions = (index) => ({
    shouldFailOffer: index === 0 && (options.shouldFailOffer ?? false),
    autoOpen:
      !(options.delayFirstChannel && index === 0) && !(options.delaySecondChannel && index > 0),
  });

  const mockFetch: typeof fetch = Object.assign(
    async (input: URL | RequestInfo, init?: RequestInit): Promise<Response> => {
      const url = String(input);
      requests.push({ url, init });
      if (url.endsWith("/interactions")) {
        if (options.deferInteraction) {
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new Error("Request aborted")), {
              once: true,
            });
          });
        }

        return Response.json({ id: "interaction-1" });
      }

      return Response.json({ answer_sdp: "answer-sdp" });
    },
    { preconnect: () => undefined },
  );
  Object.defineProperty(globalThis, "fetch", {
    value: mockFetch,
    configurable: true,
  });

  const session = createGeminiLiveSession({
    apiKey: "user-key",
    language: "es-AR",
    systemInstruction: "Be helpful.",
    tools: [
      {
        name: "overlay",
        description: "Draw marks.",
        parameters: { type: "object" },
      },
    ],
    createVideoFrames() {
      const frames = new FakeVideoFrames();
      videoFrames.push(frames);
      return frames;
    },
  });

  session.subscribe({
    transcript(transcript) {
      transcripts.push(transcript);
    },
    toolCall(call) {
      calls.push(call);
    },
    usage(usage) {
      usages.push(usage);
    },
    error(error) {
      errors.push(error.message);
    },
    closed() {
      closedCount += 1;
    },
  });

  return {
    session,
    requests,
    peers,
    videoFrames,
    transcripts,
    calls,
    usages,
    errors,
    get closedCount() {
      return closedCount;
    },
  };
}

export function createConnection() {
  return {
    microphone: createFakeTrack("audio"),
    camera: createFakeTrack("video"),
  };
}
