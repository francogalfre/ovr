import { afterAll, beforeAll } from "bun:test";

import type { JsonObject, LiveSessionConnection } from "@ovr/contracts/live/contract";
import type { OpenAIInteractionsOptions } from "@ovr/openai/live/options";

import { FakeMediaStream, FakePeerConnection } from "@tests/live/fake-peer";
import { createFakeTrack } from "@tests/live/track";

export const API_KEY = "sk-test-openai-key";
const originalMediaStream = globalThis.MediaStream;
const originalPeerConnection = globalThis.RTCPeerConnection;
let activePeers: FakePeerConnection[] = [];

class RecordingPeerConnection extends FakePeerConnection {
  constructor() {
    super();
    activePeers.push(this);
  }
}

beforeAll(() => {
  Object.defineProperty(globalThis, "MediaStream", { configurable: true, value: FakeMediaStream });
  Object.defineProperty(globalThis, "RTCPeerConnection", {
    configurable: true,
    value: RecordingPeerConnection,
  });
});

afterAll(() => {
  Object.defineProperty(globalThis, "MediaStream", {
    configurable: true,
    value: originalMediaStream,
  });
  Object.defineProperty(globalThis, "RTCPeerConnection", {
    configurable: true,
    value: originalPeerConnection,
  });
});

export function createHarness(options: { failStatus?: number } = {}) {
  const peers: FakePeerConnection[] = [];
  activePeers = peers;
  const urls: string[] = [];
  const requests: RequestInit[] = [];
  const requestBodies: JsonObject[] = [];
  const mockFetch: typeof fetch = Object.assign(
    async (input: URL | RequestInfo, init?: RequestInit): Promise<Response> => {
      urls.push(String(input));
      requests.push(init ?? {});
      if (init?.body !== undefined) {
        requestBodies.push(JSON.parse(String(init.body)));
      }
      if (options.failStatus !== undefined) {
        return new Response("no", { status: options.failStatus });
      }
      return new Response(
        JSON.stringify({ session: { id: `session-${urls.length}` }, transport: { sdp: "answer" } }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    { preconnect: () => undefined },
  );
  const optionsForSession: OpenAIInteractionsOptions = {
    apiKey: API_KEY,
    language: "es-AR",
    systemInstruction: "Be helpful.",
    tools: [
      {
        name: "overlay",
        description: "Draw marks",
        parameters: { type: "object", properties: {} },
      },
    ],
    fetch: mockFetch,
  };
  return { optionsForSession, peers, urls, requests, requestBodies };
}

export function createConnection(): LiveSessionConnection {
  return {
    microphone: createFakeTrack("audio"),
    camera: createFakeTrack("video"),
  };
}

export function waitFor(predicate: () => boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    function check(): void {
      if (predicate()) {
        resolve();
        return;
      }
      if (Date.now() - startedAt > 1_000) {
        reject(new Error("Timed out waiting for condition"));
        return;
      }
      globalThis.setTimeout(check, 1);
    }
    check();
  });
}
