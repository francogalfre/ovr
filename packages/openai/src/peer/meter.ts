import type { AudioLevelMeter } from "@ovr/openai/peer/schema";

export function createBrowserAudioLevelMeter(stream: MediaStream): AudioLevelMeter {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);

  void context.resume();

  return {
    readLevel() {
      analyser.getFloatTimeDomainData(samples);

      return calculateRootMeanSquare(samples);
    },
    close() {
      void context.close();
    },
  };
}

function calculateRootMeanSquare(samples: Float32Array): number {
  const sumOfSquares = samples.reduce((sum, sample) => sum + sample * sample, 0);

  return Math.sqrt(sumOfSquares / samples.length);
}
