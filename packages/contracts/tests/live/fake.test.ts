import { describe, expect, test } from "bun:test";

import type { FakeLiveScript } from "@ovr/contracts/live/schema";
import { createFakeLiveSession } from "@ovr/contracts/live/fake";

import { createFakeTrack } from "@tests/live/track";

describe("createFakeLiveSession", () => {
  test("scripts connect, transcript, interrupted, usage and closed events", async () => {
    const script: FakeLiveScript = {
      connectEvents: [
        { type: "transcript", transcript: { source: "user", text: "Donde esta el tornillo" } },
        { type: "speakingStarted" },
        { type: "interrupted" },
        { type: "speakingStopped" },
        {
          type: "usage",
          usage: { inputTokens: 12, outputTokens: 8, totalTokens: 20, activeSeconds: null },
        },
      ],
    };
    const session = createFakeLiveSession(script);
    const seen: string[] = [];

    session.subscribe({
      transcript(transcript) {
        seen.push(`transcript:${transcript.source}:${transcript.text}`);
      },
      speakingStarted() {
        seen.push("speakingStarted");
      },
      speakingStopped() {
        seen.push("speakingStopped");
      },
      interrupted() {
        seen.push("interrupted");
      },
      usage(usage) {
        seen.push(`usage:${usage.totalTokens}`);
      },
      closed() {
        seen.push("closed");
      },
    });

    const microphone = createFakeTrack("audio");
    const camera = createFakeTrack("video");

    await session.connect({ microphone, camera });

    expect(session.connects).toEqual([{ microphone, camera }]);
    expect(seen).toEqual([
      "transcript:user:Donde esta el tornillo",
      "speakingStarted",
      "interrupted",
      "speakingStopped",
      "usage:20",
    ]);

    session.close();

    expect(seen.at(-1)).toBe("closed");
  });

  test("round trips a tool call and records camera and context changes", async () => {
    const script: FakeLiveScript = {
      connectEvents: [
        {
          type: "toolCall",
          toolCall: { callId: "call-1", name: "mark", arguments: { object: "tornillo" } },
        },
      ],
      onToolResponse(response) {
        return [
          {
            type: "transcript",
            transcript: {
              source: "model",
              text: `${response.callId}:${String(response.output.result)}`,
            },
          },
        ];
      },
    };
    const session = createFakeLiveSession(script);
    const transcripts: string[] = [];

    session.subscribe({
      transcript(transcript) {
        transcripts.push(transcript.text);
      },
    });

    const camera = createFakeTrack("video");

    await session.connect({ microphone: createFakeTrack("audio"), camera: null });
    session.respondToTool("call-1", { result: "marcado" });
    session.addContext("Paso 2");
    session.setCamera(camera);
    session.setCamera(null);

    expect(session.toolResponses).toEqual([{ callId: "call-1", output: { result: "marcado" } }]);
    expect(transcripts).toEqual(["call-1:marcado"]);
    expect(session.contexts).toEqual(["Paso 2"]);
    expect(session.cameraTracks).toEqual([camera, null]);
  });

  test("plays scripted error events", () => {
    const session = createFakeLiveSession();
    const errors: string[] = [];

    session.subscribe({
      error(error) {
        errors.push(error.message);
      },
    });

    session.play({ type: "error", error: { message: "quota exceeded" } });

    expect(errors).toEqual(["quota exceeded"]);
  });

  test("emits closed once when closed twice", () => {
    const session = createFakeLiveSession();
    let closedCount = 0;

    session.subscribe({
      closed() {
        closedCount += 1;
      },
    });

    session.close();
    session.close();

    expect(closedCount).toBe(1);
  });
});
