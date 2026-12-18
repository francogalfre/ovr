import { describe, expect, test } from "bun:test";

import type {
  LiveSessionError,
  LiveToolCall,
  LiveToolDefinition,
  LiveTranscript,
  LiveUsage,
} from "@/live/contract";
import { createGeminiLiveSession } from "@/live/gemini/session";
import { SOUL_INSTRUCTION } from "@/live/gemini/soul";

import {
  createFakeAudioFactory,
  createFakeGeminiClient,
  createFakeVideoFactory,
} from "@tests/live/gemini/fakes";
import { createFakeTrack } from "@tests/live/track";

function waitForPromises(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function createHarness(tools: readonly LiveToolDefinition[] = []) {
  const client = createFakeGeminiClient();
  const audio = createFakeAudioFactory();
  const video = createFakeVideoFactory();
  const receivedApiKeys: string[] = [];
  const transcripts: LiveTranscript[] = [];
  const toolCalls: LiveToolCall[] = [];
  const usages: LiveUsage[] = [];
  const errors: LiveSessionError[] = [];
  let speakingStartedCount = 0;
  let speakingStoppedCount = 0;
  let interruptedCount = 0;
  let closedCount = 0;

  const session = createGeminiLiveSession({
    apiKey: "user-key",
    tools,
    createClient(apiKey) {
      receivedApiKeys.push(apiKey);
      return client;
    },
    createAudio: audio.factory,
    createVideo: video.factory,
  });

  session.subscribe({
    transcript(transcript) {
      transcripts.push(transcript);
    },
    toolCall(toolCall) {
      toolCalls.push(toolCall);
    },
    speakingStarted() {
      speakingStartedCount += 1;
    },
    speakingStopped() {
      speakingStoppedCount += 1;
    },
    interrupted() {
      interruptedCount += 1;
    },
    usage(usage) {
      usages.push(usage);
    },
    closed() {
      closedCount += 1;
    },
    error(error) {
      errors.push(error);
    },
  });

  return {
    client,
    audio,
    video,
    session,
    receivedApiKeys,
    transcripts,
    toolCalls,
    usages,
    errors,
    get speakingStartedCount() {
      return speakingStartedCount;
    },
    get speakingStoppedCount() {
      return speakingStoppedCount;
    },
    get interruptedCount() {
      return interruptedCount;
    },
    get closedCount() {
      return closedCount;
    },
  };
}

describe("createGeminiLiveSession", () => {
  test("connects with the key, model, SOUL and tools and streams audio and video", async () => {
    const toolParameters = {
      type: "object",
      properties: { object: { type: "string" } },
      required: ["object"],
    };
    const tools: LiveToolDefinition[] = [
      { name: "mark", description: "Marks an object", parameters: toolParameters },
    ];
    const harness = createHarness(tools);
    const microphone = createFakeTrack("audio");
    const camera = createFakeTrack("video");

    await harness.session.connect({ microphone, camera });

    expect(harness.receivedApiKeys).toEqual(["user-key"]);
    expect(harness.client.connections).toHaveLength(1);
    expect(harness.client.connections[0]?.model).toBe("gemini-live-1");
    expect(harness.client.connections[0]?.systemInstruction).toBe(SOUL_INSTRUCTION);
    expect(harness.client.connections[0]?.tools).toEqual(tools);
    expect(harness.audio.audios[0]?.microphone).toBe(microphone);
    expect(harness.video.frames[0]?.tracks).toEqual([camera]);

    harness.audio.audios[0]?.emitChunk("YXVkaW8=");
    harness.video.frames[0]?.emitFrame("ZnJhbWU=");

    expect(harness.client.sessions[0]?.audioChunks).toEqual(["YXVkaW8="]);
    expect(harness.client.sessions[0]?.videoFrames).toEqual(["ZnJhbWU="]);

    harness.session.addContext("Paso 2");
    expect(harness.client.sessions[0]?.contextsSent).toEqual(["Paso 2"]);

    const otherCamera = createFakeTrack("video");
    harness.session.setCamera(otherCamera);
    expect(harness.video.frames[0]?.tracks.at(-1)).toBe(otherCamera);
  });

  test("emits transcripts, tool round trip, interruption, usage and closed", async () => {
    const harness = createHarness();
    const microphone = createFakeTrack("audio");
    const camera = createFakeTrack("video");

    await harness.session.connect({ microphone, camera });

    const geminiSession = harness.client.sessions[0];
    geminiSession?.emitMessage({
      serverContent: {
        inputTranscription: { text: "Hola" },
        outputTranscription: { text: "Listo" },
      },
    });
    expect(harness.transcripts).toEqual([
      { source: "user", text: "Hola" },
      { source: "model", text: "Listo" },
    ]);

    geminiSession?.emitMessage({
      toolCall: {
        functionCalls: [{ id: "call-1", name: "mark", args: { object: "tornillo" } }],
      },
    });
    expect(harness.toolCalls).toEqual([
      { callId: "call-1", name: "mark", arguments: { object: "tornillo" } },
    ]);

    harness.session.respondToTool("call-1", { result: "marcado" });
    expect(geminiSession?.toolResponses).toEqual([
      { callId: "call-1", name: "mark", output: { result: "marcado" } },
    ]);

    geminiSession?.emitMessage({
      serverContent: {
        modelTurn: {
          parts: [{ inlineData: { data: "YXVkaW8=", mimeType: "audio/pcm;rate=24000" } }],
        },
      },
    });
    expect(harness.audio.audios[0]?.playedChunks).toEqual(["YXVkaW8="]);
    expect(harness.speakingStartedCount).toBe(1);

    geminiSession?.emitMessage({ serverContent: { interrupted: true } });
    expect(harness.audio.audios[0]?.clearCount).toBe(1);
    expect(harness.speakingStoppedCount).toBe(1);
    expect(harness.interruptedCount).toBe(1);

    geminiSession?.emitMessage({
      usageMetadata: { promptTokenCount: 10, responseTokenCount: 4, totalTokenCount: 14 },
    });
    expect(harness.usages).toEqual([
      { inputTokens: 10, outputTokens: 4, totalTokens: 14, activeSeconds: null },
    ]);

    harness.session.close();

    expect(geminiSession?.isClosed).toBe(true);
    expect(harness.audio.audios[0]?.isClosed).toBe(true);
    expect(harness.video.frames[0]?.isClosed).toBe(true);
    expect(microphone.isStopped).toBe(true);
    expect(camera.isStopped).toBe(true);
    expect(harness.closedCount).toBe(1);

    harness.session.close();
    expect(harness.closedCount).toBe(1);
  });

  test("reconnects once with the last context, then surfaces error", async () => {
    const harness = createHarness();
    const microphone = createFakeTrack("audio");
    const camera = createFakeTrack("video");

    await harness.session.connect({ microphone, camera });
    harness.session.addContext("Paso 3: girar el tornillo");
    expect(harness.client.sessions[0]?.contextsSent).toEqual(["Paso 3: girar el tornillo"]);

    harness.client.sessions[0]?.drop(1006, "network lost");
    await waitForPromises();

    expect(harness.client.connections).toHaveLength(2);
    expect(harness.client.sessions).toHaveLength(2);
    expect(harness.client.sessions[1]?.parameters.systemInstruction).toBe(SOUL_INSTRUCTION);
    expect(harness.client.sessions[1]?.contextsSent).toEqual(["Paso 3: girar el tornillo"]);
    expect(harness.errors).toEqual([]);

    harness.client.sessions[1]?.emitMessage({
      serverContent: { outputTranscription: { text: "Listo" } },
    });
    expect(harness.transcripts).toEqual([{ source: "model", text: "Listo" }]);

    harness.client.sessions[1]?.drop(1006, "still down");
    await waitForPromises();

    expect(harness.client.connections).toHaveLength(2);
    expect(harness.errors).toHaveLength(1);
    expect(harness.errors[0]?.message).toContain("still down");
    expect(harness.closedCount).toBe(1);
    expect(microphone.isStopped).toBe(true);
    expect(camera.isStopped).toBe(true);
  });

  test("surfaces error when the reconnection fails", async () => {
    const harness = createHarness();
    const microphone = createFakeTrack("audio");
    const camera = createFakeTrack("video");

    await harness.session.connect({ microphone, camera });
    harness.client.connectErrors.push("quota exceeded");
    harness.client.sessions[0]?.drop(1006, "network lost");
    await waitForPromises();

    expect(harness.client.connections).toHaveLength(2);
    expect(harness.client.sessions).toHaveLength(1);
    expect(harness.errors).toEqual([{ message: "quota exceeded" }]);
    expect(harness.closedCount).toBe(1);
    expect(microphone.isStopped).toBe(true);
    expect(camera.isStopped).toBe(true);
  });

  test("emits error and rejects when the first connection fails", async () => {
    const harness = createHarness();
    const microphone = createFakeTrack("audio");
    const camera = createFakeTrack("video");

    harness.client.connectErrors.push("invalid key");

    await expect(harness.session.connect({ microphone, camera })).rejects.toThrow("invalid key");
    expect(harness.errors).toEqual([{ message: "invalid key" }]);
    expect(harness.closedCount).toBe(1);
    expect(microphone.isStopped).toBe(true);
    expect(camera.isStopped).toBe(true);
  });
});
