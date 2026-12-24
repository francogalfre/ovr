import type { LevelMeter } from "@ovr/copilot/audio/schema";

export function createLevelMeter(context: AudioContext, track: MediaStreamTrack): LevelMeter {
  const source = context.createMediaStreamSource(new MediaStream([track]));
  const analyser = context.createAnalyser();
  const samples = new Float32Array(analyser.fftSize);

  source.connect(analyser);

  return {
    readLevel() {
      analyser.getFloatTimeDomainData(samples);
      const sumOfSquares = samples.reduce((sum, sample) => sum + sample * sample, 0);

      return Math.sqrt(sumOfSquares / samples.length);
    },
    close: () => source.disconnect(),
  };
}
