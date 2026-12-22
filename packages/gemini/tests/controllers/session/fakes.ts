import { onTestFinished } from "bun:test";

import type { JsonObject, LiveUsage } from "@ovr/contracts/live/contract";
import type { Logger } from "@ovr/observability/schema";
import { createGeminiLiveSession } from "@ovr/gemini/controllers/session";
import type { GeminiInteractionsOptions } from "@ovr/gemini/options";

import { createFakeTrack } from "@tests/track";
import {
  FakeMediaStream,
  FakePeerConnection,
  FakeVideoFrames,
} from "@tests/controllers/session/fake-peer";
import type { FakePeerOptions } from "@tests/controllers/session/fake-peer";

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

function installBrowserGlobals(): void {
  Object.defineProperty(globalThis, "MediaStream", {
    value: FakeMediaStream,
    configurable: true,
  });
  Object.defineProperty(globalThis, "RTCPeerConnection", {
    value: FakeRTCPeerConnection,
    configurable: true,
  });
  onTestFinished(restoreBrowserGlobals);
}

function restoreBrowserGlobals(): void {
  restoreGlobal("MediaStream", originalMediaStreamDescriptor);
  restoreGlobal("RTCPeerConnection", originalPeerConnectionDescriptor);
  restoreGlobal("fetch", originalFetchDescriptor);
}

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
    serverInitiatedEventChannel?: boolean;
    deferInteraction?: boolean;
    logger?: Logger;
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
  installBrowserGlobals();
  activePeers = peers;
  createPeerOptions = (index) => ({
    shouldFailOffer: index === 0 && (options.shouldFailOffer ?? false),
    autoOpen:
      !(options.delayFirstChannel && index === 0) && !(options.delaySecondChannel && index > 0),
    serverInitiatedEventChannel: options.serverInitiatedEventChannel ?? false,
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

  const sessionOptions: GeminiInteractionsOptions = {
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
  };

  if (options.logger !== undefined) {
    sessionOptions.logger = options.logger;
  }

  const session = createGeminiLiveSession(sessionOptions);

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
