import { describe, expect, test } from "bun:test";

import {
  API_KEY,
  connectHarness,
  createHarness,
  installFakeWebRtc,
  startPeer,
} from "@tests/fakes/session";
import { createFakeTrack } from "@tests/fakes/track";
import { waitFor } from "@tests/fakes/wait";

const peers = installFakeWebRtc();

describe("createOpenAILiveSession startup", () => {
  test("negotiates send-only video, posts the session and never sends session.start", async () => {
    const harness = createHarness(peers);
    const { peer, channel, microphone, camera } = await connectHarness(harness);

    expect(peer.steps).toEqual(["transceiver:video:sendonly", "offer", "answer"]);
    expect(peer.tracks).toEqual([microphone]);
    expect(peer.cameraSender.replaced).toEqual([camera]);
    expect(channel.sent).toEqual([]);
    expect(new Headers(harness.requests[0]?.headers).get("authorization")).toBe(
      `Bearer ${API_KEY}`,
    );
    expect(harness.requestBodies[0]).toEqual({
      transport: { type: "webrtc", sdp: "offer-sdp" },
      session: {
        model: "gpt-live-1.2",
        instructions: "Be helpful.",
        delegation: {
          type: "responses",
          responses: {
            model: "gpt-6-luna",
            instructions: "Use the tools.",
            tools: [
              {
                type: "function",
                name: "overlay",
                description: "Draw marks",
                parameters: { type: "object" },
                strict: false,
              },
            ],
            tool_choice: "auto",
          },
        },
      },
    });
  });

  test("negotiates video even when the camera starts off", async () => {
    const harness = createHarness(peers);
    const connected = harness.session.connect({
      microphone: createFakeTrack("audio"),
      camera: null,
    });
    const peer = await startPeer(peers, 0);
    await connected;

    expect(peer.steps).toContain("transceiver:video:sendonly");
    expect(peer.cameraSender.replaced).toEqual([null]);
  });

  test("rejects when the server sends an error before session.started", async () => {
    const harness = createHarness(peers);
    const connected = harness.session.connect({
      microphone: createFakeTrack("audio"),
      camera: null,
    });
    await waitFor(() => peers[0]?.dataChannel.readyState === "open");
    peers[0]?.dataChannel.receive({
      type: "error",
      error: { code: "invalid_model", message: "secret detail" },
    });

    await expect(connected).rejects.toThrow("invalid_model");
    expect(harness.recorded).toEqual([
      "error:OpenAI Live could not start (invalid_model)",
      "closed",
    ]);
  });

  test("rejects when session.started never arrives", async () => {
    const harness = createHarness(peers, { startTimeoutInMilliseconds: 20 });

    await expect(
      harness.session.connect({ microphone: createFakeTrack("audio"), camera: null }),
    ).rejects.toThrow("start_timeout");
    expect(peers[0]?.isClosed).toBe(true);
  });

  test("maps setup failures to safe messages", async () => {
    const harness = createHarness(peers, {}, 401);

    await expect(
      harness.session.connect({ microphone: createFakeTrack("audio"), camera: null }),
    ).rejects.toThrow("invalid_api_key");
    expect(harness.recorded[0]).not.toContain(API_KEY);
  });

  test("resolves quietly when closed while connecting", async () => {
    const harness = createHarness(peers);
    const connected = harness.session.connect({
      microphone: createFakeTrack("audio"),
      camera: null,
    });
    harness.session.close();

    await expect(connected).resolves.toBeUndefined();
    expect(harness.recorded).toEqual(["closed"]);
  });
});

describe("createOpenAILiveSession reconnect", () => {
  test("sends only the latest resume context, and only to a new attempt", async () => {
    const harness = createHarness(peers);
    const { peer } = await connectHarness(harness);
    const sentBefore = peer.dataChannel.sent.length;
    harness.session.setResumeContext("step 1");
    harness.session.setResumeContext("step 2");

    expect(peer.dataChannel.sent).toHaveLength(sentBefore);
    peer.fail();
    const secondPeer = await startPeer(peers, 1);

    expect(secondPeer.dataChannel.sent).toMatchObject([{ content: "step 2" }]);
    harness.session.close();
  });

  test("reconnects once with the camera and context, then fails", async () => {
    const harness = createHarness(peers);
    const { peer, camera } = await connectHarness(harness);
    harness.session.addContext("Remember the red wire.");

    peer.fail();
    const secondPeer = await startPeer(peers, 1);

    expect(peer.isClosed).toBe(true);
    expect(secondPeer.cameraSender.replaced).toEqual([camera]);
    expect(secondPeer.dataChannel.sent).toEqual([
      {
        type: "session.thinking.append",
        event_id: expect.any(String),
        delegation_id: null,
        content: "Remember the red wire.",
      },
    ]);

    await Bun.sleep(1);
    secondPeer.fail();

    expect(peers).toHaveLength(2);
    expect(harness.recorded).toEqual([
      "error:OpenAI Live connection lost (connection_lost)",
      "closed",
    ]);
  });
});
