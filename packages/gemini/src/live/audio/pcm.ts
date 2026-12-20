import {
  BYTES_PER_PCM16_SAMPLE,
  PCM16_NEGATIVE_MAX,
  PCM16_POSITIVE_MAX,
} from "@ovr/gemini/live/audio/limits";

export function floatToPcm16(samples: Float32Array): Int16Array {
  const output = new Int16Array(samples.length);

  for (let index = 0; index < samples.length; index += 1) {
    const sample = Math.max(-1, Math.min(1, samples[index] ?? 0));
    const scale = sample < 0 ? PCM16_NEGATIVE_MAX : PCM16_POSITIVE_MAX;
    output[index] = Math.round(sample * scale);
  }

  return output;
}

export function pcm16ToBytes(samples: Int16Array): ArrayBuffer {
  const bytes = new ArrayBuffer(samples.length * BYTES_PER_PCM16_SAMPLE);
  const view = new DataView(bytes);

  for (let index = 0; index < samples.length; index += 1) {
    view.setInt16(index * BYTES_PER_PCM16_SAMPLE, samples[index] ?? 0, true);
  }

  return bytes;
}

export function floatToPcm16Bytes(samples: Float32Array): ArrayBuffer {
  return pcm16ToBytes(floatToPcm16(samples));
}

export function bytesToFloat32(bytes: Uint8Array): Float32Array {
  const sampleCount = Math.floor(bytes.length / BYTES_PER_PCM16_SAMPLE);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const samples = new Float32Array(sampleCount);

  for (let index = 0; index < sampleCount; index += 1) {
    const value = view.getInt16(index * BYTES_PER_PCM16_SAMPLE, true);
    samples[index] = value / PCM16_NEGATIVE_MAX;
  }

  return samples;
}

export function mixToMono(channels: readonly Float32Array[]): Float32Array {
  const first = channels[0];
  if (first === undefined) {
    return new Float32Array(0);
  }

  if (channels.length === 1) {
    return first;
  }

  const output = new Float32Array(first.length);

  for (let index = 0; index < first.length; index += 1) {
    let total = 0;
    for (const channel of channels) {
      total += channel[index] ?? 0;
    }
    output[index] = total / channels.length;
  }

  return output;
}
