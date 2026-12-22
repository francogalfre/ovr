import { afterAll, beforeAll } from "bun:test";

import type { JsonObject, LiveSession, LiveSessionListener } from "@ovr/contracts/live/contract";
import { createOpenAILiveSession } from "@ovr/openai/controllers/session";
import type { OpenAILiveSessionOptions } from "@ovr/openai/options";

import { createFakeMeter } from "@tests/fakes/meter";
import { FakeMediaStream, FakePeerConnection } from "@tests/fakes/peer";
import { createFakeTrack } from "@tests/fakes/track";
import { waitFor } from "@tests/fakes/wait";

export const API_KEY = "sk-test-openai-key";

export function installFakeWebRtc(): FakePeerConnection[] {
  const peers: FakePeerConnection[] = [];
  const originalMediaStream = globalThis.MediaStream;
  const originalPeerConnection = globalThis.RTCPeerConnection;

  class RecordingPeerConnection extends FakePeerConnection {
    constructor() {
      super();
      peers.push(this);
    }
  }

  beforeAll(() => {
    defineGlobal("MediaStream", FakeMediaStream);
    defineGlobal("RTCPeerConnection", RecordingPeerConnection);
  });

  afterAll(() => {
    defineGlobal("MediaStream", originalMediaStream);
    defineGlobal("RTCPeerConnection", originalPeerConnection);
  });

  return peers;
}

function defineGlobal(name: string, implementation: Function): void {
  Object.defineProperty(globalThis, name, { configurable: true, value: implementation });
}

export function createHarness(
  peers: FakePeerConnection[],
  overrides: Partial<OpenAILiveSessionOptions> = {},
  status = 201,
) {
  peers.length = 0;
  const requestBodies: JsonObject[] = [];
  const requests: RequestInit[] = [];
  const meter = createFakeMeter();
  const fakeFetch: typeof fetch = Object.assign(
    async (_input: URL | RequestInfo, init?: RequestInit): Promise<Response> => {
      requests.push(init ?? {});
      requestBodies.push(JSON.parse(String(init?.body)));

      return Response.json({ session: { id: "live_1" }, transport: { sdp: "answer" } }, { status });
    },
    { preconnect: () => undefined },
  );
  const session = createOpenAILiveSession({
    apiKey: API_KEY,
    language: "es-AR",
    systemInstruction: "Be helpful.",
    backendInstruction: "Use the tools.",
    tools: [{ name: "overlay", description: "Draw marks", parameters: { type: "object" } }],
    fetch: fakeFetch,
    createAudioLevelMeter: () => meter,
    ...overrides,
  });
  const recorded = record(session);

  return { session, peers, requests, requestBodies, meter, recorded };
}

function record(session: LiveSession) {
  const events: string[] = [];
  const listener: LiveSessionListener = {
    transcript: (transcript) => events.push(`${transcript.source}:${transcript.text}`),
    toolCall: (toolCall) => events.push(`tool:${toolCall.callId}`),
    speakingStarted: () => events.push("speakingStarted"),
    speakingStopped: () => events.push("speakingStopped"),
    interrupted: () => events.push("interrupted"),
    usage: (usage) => events.push(`usage:${usage.activeSeconds}`),
    closed: () => events.push("closed"),
    error: (error) => events.push(`error:${error.message}`),
  };

  session.subscribe(listener);

  return events;
}

export async function connectHarness(harness: ReturnType<typeof createHarness>) {
  const microphone = createFakeTrack("audio");
  const camera = createFakeTrack("video");
  const connected = harness.session.connect({ microphone, camera });
  const peer = await startPeer(harness.peers, 0);

  await connected;

  return { peer, channel: peer.dataChannel, microphone, camera };
}

export async function startPeer(
  peers: FakePeerConnection[],
  index: number,
): Promise<FakePeerConnection> {
  await waitFor(() => peers[index]?.dataChannel.readyState === "open");
  const peer = peers[index];

  if (peer === undefined) {
    throw new Error("Expected a peer connection");
  }

  peer.dataChannel.receive({ type: "session.started" });

  return peer;
}
