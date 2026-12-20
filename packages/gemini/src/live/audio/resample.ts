import type { Resampler } from "@ovr/gemini/live/audio/schema";

export function createResampler(inputSampleRate: number, outputSampleRate: number): Resampler {
  const step = inputSampleRate / outputSampleRate;
  let pending = new Float32Array(0);
  let position = 0;

  function process(input: Float32Array): Float32Array {
    if (inputSampleRate === outputSampleRate) {
      return input;
    }

    if (input.length === 0) {
      return new Float32Array(0);
    }

    const joined = new Float32Array(pending.length + input.length);
    joined.set(pending);
    joined.set(input, pending.length);

    const output: number[] = [];

    while (Math.floor(position) + 1 < joined.length) {
      const index = Math.floor(position);
      const fraction = position - index;
      const start = joined[index] ?? 0;
      const end = joined[index + 1] ?? 0;
      output.push(start + (end - start) * fraction);
      position += step;
    }

    const keepFrom = Math.min(Math.floor(position), joined.length);
    pending = joined.slice(keepFrom);
    position -= keepFrom;

    return Float32Array.from(output);
  }

  return { process };
}
