import { describe, expect, test } from "bun:test";

import { encodeBase64 } from "@ovr/gemini/live/audio/base64";
import { pcm16ToBytes } from "@ovr/gemini/live/audio/pcm";
import { createPlayer } from "@ovr/gemini/live/audio/player";
import type { PlaybackSource } from "@ovr/gemini/live/audio/schema";

type FakeSource = PlaybackSource & {
  readonly samples: Float32Array;
  readonly startTimesInSeconds: number[];
  isStopped: boolean;
  isDisconnected: boolean;
  finish: () => void;
};

function createFakePlaybackContext() {
  const sources: FakeSource[] = [];
  let currentTime = 10;

  return {
    sources,
    context: {
      get currentTime() {
        return currentTime;
      },
      createSource(samples: Float32Array) {
        const startTimesInSeconds: number[] = [];
        let endedHandler: (() => void) | null = null;
        const source: FakeSource = {
          samples,
          startTimesInSeconds,
          isStopped: false,
          isDisconnected: false,
          durationInSeconds: samples.length / 24000,
          setEndedHandler(handler) {
            endedHandler = handler;
          },
          start(whenInSeconds) {
            startTimesInSeconds.push(whenInSeconds);
          },
          stop() {
            source.isStopped = true;
          },
          disconnect() {
            source.isDisconnected = true;
          },
          finish() {
            endedHandler?.();
          },
        };

        sources.push(source);

        return source;
      },
    },
  };
}

function encodeChunk(samples: readonly number[]): string {
  const bytes = pcm16ToBytes(Int16Array.from(samples));

  return encodeBase64(new Uint8Array(bytes));
}

describe("createPlayer", () => {
  test("schedules 24 kHz chunks back to back without gaps", () => {
    const { context, sources } = createFakePlaybackContext();
    const events: string[] = [];
    const player = createPlayer(context, {
      onSpeakingStarted() {
        events.push("started");
      },
      onSpeakingStopped() {
        events.push("stopped");
      },
    });
    const firstChunk = encodeChunk([0, 16384]);

    player.play(firstChunk);
    player.play(firstChunk);

    expect(events).toEqual(["started"]);
    expect(sources[0]?.startTimesInSeconds).toEqual([10]);
    expect(sources[1]?.startTimesInSeconds).toEqual([10 + 2 / 24000]);
    expect(sources[0]?.samples.length).toBe(2);
    expect(sources[0]?.samples[1] ?? 0).toBeCloseTo(0.5, 5);

    sources[0]?.finish();
    expect(events).toEqual(["started"]);

    sources[1]?.finish();
    expect(events).toEqual(["started", "stopped"]);
  });

  test("clears queued playback on interruption and plays again after it", () => {
    const { context, sources } = createFakePlaybackContext();
    const events: string[] = [];
    const player = createPlayer(context, {
      onSpeakingStarted() {
        events.push("started");
      },
      onSpeakingStopped() {
        events.push("stopped");
      },
    });
    const firstChunk = encodeChunk([0, 16384]);

    player.play(firstChunk);
    player.play(firstChunk);
    player.clear();

    expect(sources[0]?.isStopped).toBe(true);
    expect(sources[0]?.isDisconnected).toBe(true);
    expect(sources[1]?.isStopped).toBe(true);
    expect(events).toEqual(["started", "stopped"]);

    player.play(firstChunk);

    expect(sources[2]?.startTimesInSeconds).toEqual([10]);
    expect(events).toEqual(["started", "stopped", "started"]);
  });

  test("ignores empty PCM chunks", () => {
    const { context, sources } = createFakePlaybackContext();
    const events: string[] = [];
    const player = createPlayer(context, {
      onSpeakingStarted() {
        events.push("started");
      },
      onSpeakingStopped() {
        events.push("stopped");
      },
    });

    player.play("");

    expect(sources).toEqual([]);
    expect(events).toEqual([]);
  });
});
