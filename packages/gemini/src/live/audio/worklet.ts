import { floatToPcm16, mixToMono, pcm16ToBytes } from "@ovr/gemini/live/audio/pcm";
import { createResampler } from "@ovr/gemini/live/audio/resample";
import { PCM_PROCESSOR_NAME } from "@ovr/gemini/live/audio/limits";
import type { Resampler } from "@ovr/gemini/live/audio/schema";
import { GEMINI_AUDIO_INPUT_SAMPLE_RATE } from "@ovr/gemini/live/limits";

declare const sampleRate: number;

declare class AudioWorkletProcessor {
  readonly port: MessagePort;
  process(inputs: Float32Array[][]): boolean;
}

declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void;

class PcmProcessor extends AudioWorkletProcessor {
  private readonly resampler: Resampler = createResampler(
    sampleRate,
    GEMINI_AUDIO_INPUT_SAMPLE_RATE,
  );

  override process(inputs: Float32Array[][]): boolean {
    const channels = inputs[0];
    if (channels === undefined || channels.length === 0) {
      return true;
    }

    const monoSamples = mixToMono(channels);
    const resampled = this.resampler.process(monoSamples);
    if (resampled.length === 0) {
      return true;
    }

    const bytes = pcm16ToBytes(floatToPcm16(resampled));
    this.port.postMessage(bytes, [bytes]);

    return true;
  }
}

registerProcessor(PCM_PROCESSOR_NAME, PcmProcessor);
