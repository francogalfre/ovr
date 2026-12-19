import { describe, expect, test } from "bun:test";

import { createConnection, createHarness } from "@tests/live/gemini/session/fakes";
import { createFakeTrack } from "@tests/live/track";

describe("createGeminiLiveSession with WebRTC", () => {
  test("creates a private interaction and handles captions, tools, usage, and close", async () => {
    const harness = createHarness();
    const connection = createConnection();

    await harness.session.connect(connection);

    expect(harness.requests).toHaveLength(2);
    expect(harness.requests[0]?.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
    );
    expect(harness.requests[0]?.init?.headers).toMatchObject({
      "x-goog-api-key": "user-key",
    });
    expect(String(harness.requests[0]?.init?.body)).not.toContain("user-key");
    expect(harness.peers[0]?.audioTracks).toEqual([connection.microphone]);
    expect(harness.videoFrames[0]?.tracks).toEqual([connection.camera]);

    const channel = harness.peers[0]?.dataChannel;
    channel?.receive({
      event_type: "output.transcript.start",
      transcript_id: "transcript-1",
      source: "model",
    });
    channel?.receive({
      event_type: "output.transcript.delta",
      transcript_id: "transcript-1",
      transcription_type: "final",
      text: "Listo.",
    });
    channel?.receive({ event_type: "output.transcript.stop", transcript_id: "transcript-1" });
    channel?.receive({
      event_type: "function_call",
      call_id: "call-1",
      name: "overlay",
      arguments: { target: "tornillo" },
    });
    channel?.receive({
      event_type: "usage_update",
      usage: { input_tokens: 4, output_tokens: 3, total_tokens: 7 },
    });

    expect(harness.transcripts.at(-1)).toEqual({ source: "model", text: "Listo." });
    expect(harness.calls).toEqual([
      { callId: "call-1", name: "overlay", arguments: { target: "tornillo" } },
    ]);
    expect(harness.usages).toEqual([
      { inputTokens: 4, outputTokens: 3, totalTokens: 7, activeSeconds: null },
    ]);

    harness.session.respondToTool("call-1", { drawn: ["ring-1"] });
    expect(channel?.sent.at(-1)).toEqual({
      event_type: "function_result",
      call_id: "call-1",
      name: "overlay",
      is_error: false,
      result: { drawn: ["ring-1"] },
    });

    harness.session.close();
    expect(connection.microphone.isStopped).toBe(true);
    expect(connection.camera.isStopped).toBe(true);
    expect(channel?.sent.at(-1)).toEqual({ event_type: "interaction.complete" });
    expect(harness.closedCount).toBe(0);

    channel?.receive({ event_type: "interaction.completed" });
    expect(harness.closedCount).toBe(1);
    expect(harness.peers[0]?.connectionState).toBe("closed");
  });

  test("queues tool results and context through reconnect, and uses the latest camera track", async () => {
    const harness = createHarness({ delaySecondChannel: true });
    const connection = createConnection();
    await harness.session.connect(connection);

    const oldChannel = harness.peers[0]?.dataChannel;
    oldChannel?.receive({
      event_type: "function_call",
      call_id: "call-1",
      name: "overlay",
      arguments: {},
    });
    oldChannel?.receive({ event_type: "interaction.requires_reconnection" });
    await new Promise((resolve) => setTimeout(resolve, 0));

    const latestCamera = createFakeTrack("video");
    harness.session.setCamera(latestCamera);
    harness.session.respondToTool("call-1", { drawn: ["ring-1"] });
    harness.session.addContext("Preferencias nuevas");

    const replacementChannel = harness.peers[1]?.dataChannel;
    expect(replacementChannel?.readyState).toBe("connecting");
    harness.peers[0]?.fail();
    replacementChannel?.open();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(harness.errors).toEqual([]);
    expect(harness.peers).toHaveLength(2);
    expect(harness.videoFrames[0]?.tracks.at(-1)).toBe(latestCamera);
    expect(replacementChannel?.sent).toEqual([
      {
        event_type: "function_result",
        call_id: "call-1",
        name: "overlay",
        is_error: false,
        result: { drawn: ["ring-1"] },
      },
      {
        event_type: "input",
        content: [{ type: "text", text: "Preferencias nuevas" }],
      },
    ]);

    harness.session.close();
    replacementChannel?.receive({ event_type: "interaction.completed" });
    expect(latestCamera.isStopped).toBe(true);
  });

  test("emits an error on connection failure and best-effort cancels the interaction", async () => {
    const harness = createHarness({ shouldFailOffer: true });
    const connection = createConnection();

    await expect(harness.session.connect(connection)).rejects.toThrow("Offer failed");

    expect(harness.errors).toEqual(["Offer failed"]);
    expect(connection.microphone.isStopped).toBe(true);
    expect(connection.camera.isStopped).toBe(true);
    expect(harness.peers[0]?.dataChannel.sent).toEqual([]);

    harness.peers[0]?.dataChannel.open();
    expect(harness.peers[0]?.dataChannel.sent).toEqual([{ event_type: "interaction.cancel" }]);
    harness.peers[0]?.dataChannel.receive({ event_type: "interaction.cancelled" });
    expect(harness.closedCount).toBe(1);
  });

  test("aborts pending setup and closes when the session is stopped", async () => {
    const harness = createHarness({ deferInteraction: true });
    const connection = createConnection();
    const connecting = harness.session.connect(connection);

    await Promise.resolve();
    expect(harness.requests[0]?.init?.signal).toBeInstanceOf(AbortSignal);

    harness.session.close();
    await expect(connecting).rejects.toThrow("Request aborted");

    expect(connection.microphone.isStopped).toBe(true);
    expect(connection.camera.isStopped).toBe(true);
    expect(harness.peers).toHaveLength(0);
    expect(harness.errors).toEqual([]);
    expect(harness.closedCount).toBe(1);
  });

  test("falls back to closed when stopped before the WebRTC channel opens", async () => {
    const harness = createHarness({ delayFirstChannel: true });
    const connection = createConnection();
    const connecting = harness.session.connect(connection);

    await new Promise((resolve) => setTimeout(resolve, 0));
    const channel = harness.peers[0]?.dataChannel;
    expect(channel?.readyState).toBe("connecting");

    harness.session.close();
    await expect(connecting).rejects.toThrow("cancelled");
    expect(harness.closedCount).toBe(0);

    await new Promise((resolve) => setTimeout(resolve, 2_100));

    expect(harness.closedCount).toBe(1);
    expect(harness.peers[0]?.connectionState).toBe("closed");
    expect(connection.microphone.isStopped).toBe(true);
    expect(connection.camera.isStopped).toBe(true);
  });
});
