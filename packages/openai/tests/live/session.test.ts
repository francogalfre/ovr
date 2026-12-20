import { describe, expect, test } from "bun:test";

import type { LiveSessionListener, LiveToolCall, LiveUsage } from "@ovr/contracts/live/contract";
import { OPENAI_LIVE_SESSIONS_URL } from "@ovr/openai/live/limits";
import { createOpenAILiveSession } from "@ovr/openai/live/session";

import { API_KEY, createConnection, createHarness, waitFor } from "@tests/live/harness";
import { createFakeTrack } from "@tests/live/track";

describe("createOpenAILiveSession", () => {
  test("sets up WebRTC, transcripts, tools, thinking, usage and close", async () => {
    const harness = createHarness();
    const session = createOpenAILiveSession(harness.optionsForSession);
    const transcripts: string[] = [];
    const calls: LiveToolCall[] = [];
    const events: string[] = [];
    const usages: LiveUsage[] = [];
    let closedCount = 0;
    const errors: string[] = [];
    session.subscribe({
      transcript(transcript) {
        transcripts.push(`${transcript.source}:${transcript.text}`);
      },
      toolCall(call) {
        calls.push(call);
      },
      interrupted() {
        events.push("interrupted");
      },
      usage(value) {
        usages.push(value);
      },
      closed() {
        closedCount += 1;
      },
      error(error) {
        errors.push(error.message);
      },
    });
    const microphone = createFakeTrack("audio");
    const camera = createFakeTrack("video");
    await session.connect({ microphone, camera });

    expect(harness.urls).toEqual([OPENAI_LIVE_SESSIONS_URL]);
    expect(new Headers(harness.requests[0]?.headers).get("authorization")).toBe(
      `Bearer ${API_KEY}`,
    );
    const requestBody = harness.requestBodies[0];
    expect(requestBody?.["transport"]).toEqual({ type: "webrtc", sdp: "offer-sdp" });
    expect(requestBody?.["session"]).toMatchObject({
      model: "gpt-live-1.2",
      instructions: "Be helpful.",
      delegation: { type: "responses", responses: { model: "gpt-6-luna" } },
    });
    const peer = harness.peers[0];
    if (peer === undefined) {
      throw new Error("Expected a peer connection");
    }
    expect(peer.tracks).toEqual([microphone, camera]);

    const channel = peer.dataChannel;
    channel.receive({ type: "session.output_transcript.delta", item_id: "t1", delta: "Hola" });
    channel.receive({ type: "session.output_transcript.delta", item_id: "t1", delta: "!" });
    channel.receive({ type: "session.input_transcript.delta", item_id: "u1", delta: "Si" });
    expect(transcripts).toEqual(["model:Hola", "model:Hola!", "user:Si"]);

    channel.receive({
      type: "response.event",
      event: {
        type: "response.output_item.done",
        item: {
          type: "function_call",
          call_id: "call-1",
          name: "overlay",
          arguments: JSON.stringify({ items: [{ kind: "ring", target: "screw" }] }),
        },
      },
    });
    expect(calls).toEqual([
      {
        callId: "call-1",
        name: "overlay",
        arguments: { items: [{ kind: "ring", target: "screw" }] },
      },
    ]);

    session.respondToTool("call-1", { drawn: ["call-1-ring-1"] });
    expect(channel.sent.slice(-2)).toEqual([
      {
        type: "response.item.create",
        item: {
          type: "function_call_output",
          call_id: "call-1",
          output: JSON.stringify({ drawn: ["call-1-ring-1"] }),
        },
      },
      { type: "response.create" },
    ]);

    session.addContext("The user asked about screws.");
    const thinking = channel.sent.at(-1);
    expect(thinking?.["type"]).toBe("session.thinking.append");
    expect(thinking?.["content"]).toBe("The user asked about screws.");

    channel.receive({ type: "session.interrupted" });
    expect(events).toEqual(["interrupted"]);

    session.close();
    expect(microphone.isStopped).toBe(true);
    expect(camera.isStopped).toBe(true);
    expect(channel.sent.at(-1)).toEqual({ type: "session.close" });
    channel.receive({
      type: "session.closed",
      usage: { input_tokens: 5, output_tokens: 3, total_tokens: 8 },
    });
    expect(usages.at(-1)).toEqual({
      inputTokens: 5,
      outputTokens: 3,
      totalTokens: 8,
      activeSeconds: null,
    });
    expect(closedCount).toBe(1);
    expect(errors).toEqual([]);
  });

  test("ignores malformed events and reports server errors", async () => {
    const harness = createHarness();
    const session = createOpenAILiveSession(harness.optionsForSession);
    const calls: LiveToolCall[] = [];
    const errors: string[] = [];
    session.subscribe({
      toolCall(call) {
        calls.push(call);
      },
      error(error) {
        errors.push(error.message);
      },
    });
    await session.connect(createConnection());
    const channel = harness.peers[0]?.dataChannel;
    if (channel === undefined) {
      throw new Error("Expected a data channel");
    }
    channel.dispatchEvent(new MessageEvent("message", { data: "not-json" }));
    channel.receive({
      type: "response.event",
      event: {
        type: "response.output_item.done",
        item: { type: "function_call", call_id: "bad", name: "overlay", arguments: "{" },
      },
    });
    expect(calls).toEqual([]);
    session.close();
    channel.receive({ type: "session.error", error: { message: "failed" } });
    expect(errors).toContain("failed");
  });

  test("reconnects once with saved context and fails after a second loss", async () => {
    const harness = createHarness();
    const session = createOpenAILiveSession(harness.optionsForSession);
    const errors: string[] = [];
    let closedCount = 0;
    const listener: LiveSessionListener = {
      error(error) {
        errors.push(error.message);
      },
      closed() {
        closedCount += 1;
      },
    };
    session.subscribe(listener);
    await session.connect(createConnection());
    session.addContext("Remember the red wire.");
    const firstPeer = harness.peers[0];
    if (firstPeer === undefined) {
      throw new Error("Expected a first peer");
    }
    firstPeer.fail();
    await waitFor(
      () => harness.peers.length === 2 && harness.peers[1]?.dataChannel.readyState === "open",
    );
    expect(harness.urls).toHaveLength(2);
    expect(firstPeer.dataChannel.readyState).toBe("closed");
    const secondPeer = harness.peers[1];
    if (secondPeer === undefined) {
      throw new Error("Expected a second peer");
    }
    expect(secondPeer.dataChannel.sent).toContainEqual({
      type: "session.thinking.append",
      event_id: expect.any(String),
      content: "Remember the red wire.",
    });
    secondPeer.fail();
    await waitFor(() => errors.length > 0);
    expect(harness.peers).toHaveLength(2);
    expect(closedCount).toBe(1);
    expect(errors[0]).toContain("lost");
  });

  test("reports setup failures and closes when stopped before opening", async () => {
    const failed = createHarness({ failStatus: 500 });
    const failedSession = createOpenAILiveSession(failed.optionsForSession);
    const errors: string[] = [];
    failedSession.subscribe({
      error(error) {
        errors.push(error.message);
      },
    });
    await expect(failedSession.connect(createConnection())).rejects.toThrow("500");
    expect(errors[0]).toContain("500");
    expect(errors[0]).not.toContain(API_KEY);

    const unopened = createHarness();
    const unopenedSession = createOpenAILiveSession(unopened.optionsForSession);
    let closedCount = 0;
    unopenedSession.subscribe({
      closed() {
        closedCount += 1;
      },
    });
    unopenedSession.close();
    expect(closedCount).toBe(1);
    unopenedSession.close();
    expect(closedCount).toBe(1);
  });
});
