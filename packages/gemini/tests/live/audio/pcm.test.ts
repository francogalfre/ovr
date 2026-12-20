import { describe, expect, test } from "bun:test";

import {
  bytesToFloat32,
  floatToPcm16,
  floatToPcm16Bytes,
  mixToMono,
  pcm16ToBytes,
} from "@ovr/gemini/live/audio/pcm";

describe("PCM conversion", () => {
  test("clips and scales float samples to PCM16", () => {
    const pcm = floatToPcm16(Float32Array.from([-2, -1, -0.5, 0, 0.5, 2]));

    expect(Array.from(pcm)).toEqual([-32768, -32768, -16384, 0, 16384, 32767]);
  });

  test("writes PCM16 little endian bytes", () => {
    const bytes = pcm16ToBytes(Int16Array.from([-1, 256]));

    expect(Array.from(new Uint8Array(bytes))).toEqual([0xff, 0xff, 0x00, 0x01]);
  });

  test("decodes little endian bytes to floats", () => {
    const bytes = pcm16ToBytes(Int16Array.from([-32768, 0, 16384, 32767]));

    expect(Array.from(bytesToFloat32(new Uint8Array(bytes)))).toEqual([-1, 0, 0.5, 32767 / 32768]);
  });

  test("round trips float samples through PCM16 bytes", () => {
    const samples = Float32Array.from([-1, -0.5, 0, 0.25, 0.5]);
    const bytes = floatToPcm16Bytes(samples);

    expect(Array.from(bytesToFloat32(new Uint8Array(bytes)))).toEqual([-1, -0.5, 0, 0.25, 0.5]);
  });

  test("mixes multiple channels to mono", () => {
    const mono = mixToMono([Float32Array.from([1, 0]), Float32Array.from([0, 1])]);

    expect(Array.from(mono)).toEqual([0.5, 0.5]);
  });

  test("keeps a single channel as is", () => {
    const channel = Float32Array.from([0.25, -0.5]);

    expect(mixToMono([channel])).toBe(channel);
  });
});
