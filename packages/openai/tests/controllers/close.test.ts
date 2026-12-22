import { describe, expect, test } from "bun:test";

import { connectHarness, createHarness, installFakeWebRtc } from "@tests/fakes/session";
import { createFakeTrack } from "@tests/fakes/track";
import { waitFor } from "@tests/fakes/wait";

const peers = installFakeWebRtc();

describe("close", () => {
  test("stops the camera and keeps the peer until session.closed", async () => {
    const harness = createHarness(peers);
    const { peer, channel, microphone, camera } = await connectHarness(harness);

    harness.session.close();

    expect(camera.isStopped).toBe(true);
    expect(microphone.isStopped).toBe(true);
    expect(channel.sent.at(-1)).toMatchObject({ type: "session.close" });
    expect(peer.isClosed).toBe(false);

    channel.receive({ type: "session.closed", reason: "close_requested", usage: { seconds: 21 } });

    expect(peer.isClosed).toBe(true);
    expect(harness.recorded).toEqual(["usage:21", "closed"]);
  });

  test("finishes after the timeout without session.closed", async () => {
    const harness = createHarness(peers, { closeTimeoutInMilliseconds: 10 });
    const { peer } = await connectHarness(harness);

    harness.session.close();
    await Bun.sleep(20);

    expect(peer.isClosed).toBe(true);
    expect(harness.recorded).toEqual(["closed"]);
  });

  test("cancels the session request when stopped while connecting", async () => {
    const harness = createHarness(peers);
    const connected = harness.session.connect({
      microphone: createFakeTrack("audio"),
      camera: null,
    });
    await waitFor(() => harness.requests.length === 1);

    harness.session.close();
    await connected;

    expect(harness.requests[0]?.signal?.aborted).toBe(true);
    expect(harness.recorded).toEqual(["closed"]);
  });
});

describe("server events after startup", () => {
  test("reports cumulative usage and survives a nonfatal error", async () => {
    const harness = createHarness(peers);
    const { peer, channel } = await connectHarness(harness);

    channel.receive({ type: "session.usage.updated", usage: { seconds: 12 } });
    channel.receive({ type: "error", error: { code: "immutable_field_update", message: "no" } });
    channel.receive({ type: "session.delegation.created" });
    channel.dispatchEvent(new MessageEvent("message", { data: "not-json" }));

    expect(peer.isClosed).toBe(false);
    expect(harness.recorded).toEqual(["usage:12"]);
  });

  test("groups transcript fragments by speaker", async () => {
    const harness = createHarness(peers);
    const { channel } = await connectHarness(harness);
    const fragment = { start_ms: 0, end_ms: 100 };

    channel.receive({ type: "session.output_transcript.delta", delta: "Ho", ...fragment });
    channel.receive({ type: "session.output_transcript.delta", delta: "la", ...fragment });
    channel.receive({ type: "session.input_transcript.delta", delta: "Si", ...fragment });

    expect(harness.recorded).toEqual(["model:Ho", "model:Hola", "user:Si"]);
  });
});

describe("speaking state", () => {
  test("follows the remote audio level and reports the user talking over", async () => {
    const harness = createHarness(peers);
    const { peer, channel } = await connectHarness(harness);

    peer.receiveAudio();
    await Bun.sleep(150);
    expect(harness.recorded).toEqual([]);

    harness.meter.level = 0.5;
    await Bun.sleep(150);
    channel.receive({
      type: "session.input_transcript.delta",
      delta: "Stop",
      start_ms: 0,
      end_ms: 1,
    });
    harness.meter.level = 0;
    await Bun.sleep(1_000);

    expect(harness.recorded).toEqual([
      "speakingStarted",
      "user:Stop",
      "interrupted",
      "speakingStopped",
    ]);
  });
});
