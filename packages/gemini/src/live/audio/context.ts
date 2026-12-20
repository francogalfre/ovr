import type { PlaybackContext } from "@ovr/gemini/live/audio/schema";

export function createPlaybackContext(audioContext: AudioContext): PlaybackContext {
  return {
    get currentTime() {
      return audioContext.currentTime;
    },
    createSource(samples, sampleRate) {
      const buffer = audioContext.createBuffer(1, samples.length, sampleRate);
      const channel = buffer.getChannelData(0);
      channel.set(samples);

      const node = audioContext.createBufferSource();
      node.buffer = buffer;
      node.connect(audioContext.destination);

      let endedHandler: (() => void) | null = null;
      node.addEventListener("ended", () => {
        endedHandler?.();
      });

      return {
        get durationInSeconds() {
          return buffer.duration;
        },
        setEndedHandler(handler) {
          endedHandler = handler;
        },
        start(whenInSeconds) {
          node.start(whenInSeconds);
        },
        stop() {
          node.stop();
        },
        disconnect() {
          node.disconnect();
        },
      };
    },
  };
}
