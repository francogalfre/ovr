import { describe, expect, test } from "bun:test";

import { createResampler } from "@ovr/gemini/live/audio/resample";

function createRamp(length: number): Float32Array {
  return Float32Array.from({ length }, (_, index) => index);
}

function concatenateChunks(chunks: readonly Float32Array[]): Float32Array {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const output = new Float32Array(totalLength);
  let offset = 0;

  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }

  return output;
}

describe("createResampler", () => {
  test("downsamples 48 kHz to 16 kHz with linear interpolation", () => {
    const resampler = createResampler(48000, 16000);
    const input = createRamp(12);

    expect(Array.from(resampler.process(input))).toEqual([0, 3, 6, 9]);
  });

  test("streams 44.1 kHz to 16 kHz the same as one chunk", () => {
    const input = Float32Array.from({ length: 1000 }, (_, index) => Math.sin(index * 0.05));
    const oneShot = createResampler(44100, 16000).process(input);
    const streaming = createResampler(44100, 16000);
    const chunks: Float32Array[] = [];

    for (let offset = 0; offset < input.length; offset += 128) {
      chunks.push(streaming.process(input.subarray(offset, offset + 128)));
    }

    const streamed = concatenateChunks(chunks);

    expect(streamed.length).toBe(oneShot.length);

    for (let index = 0; index < oneShot.length; index += 1) {
      expect(streamed[index] ?? 0).toBeCloseTo(oneShot[index] ?? 0, 5);
    }
  });

  test("passes samples through unchanged at the same sample rate", () => {
    const resampler = createResampler(16000, 16000);
    const input = Float32Array.from([0.1, -0.2, 0.3]);

    expect(resampler.process(input)).toBe(input);
  });

  test("returns no samples for empty input", () => {
    const resampler = createResampler(48000, 16000);

    expect(resampler.process(new Float32Array(0)).length).toBe(0);
  });
});
