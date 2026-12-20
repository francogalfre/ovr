import { decodeBase64 } from "@ovr/gemini/live/audio/base64";
import { bytesToFloat32 } from "@ovr/gemini/live/audio/pcm";
import type {
  PlaybackContext,
  PlaybackSource,
  Player,
  PlayerCallbacks,
} from "@ovr/gemini/live/audio/schema";
import { GEMINI_AUDIO_OUTPUT_SAMPLE_RATE } from "@ovr/gemini/live/limits";

export function createPlayer(context: PlaybackContext, callbacks: PlayerCallbacks): Player {
  const activeSources = new Set<PlaybackSource>();
  let isSpeaking = false;
  let nextStartTimeInSeconds = 0;

  function finishIfSilent(): void {
    if (activeSources.size > 0 || !isSpeaking) {
      return;
    }

    isSpeaking = false;
    nextStartTimeInSeconds = 0;
    callbacks.onSpeakingStopped();
  }

  function play(base64Pcm: string): void {
    const samples = bytesToFloat32(decodeBase64(base64Pcm));
    if (samples.length === 0) {
      return;
    }

    const source = context.createSource(samples, GEMINI_AUDIO_OUTPUT_SAMPLE_RATE);

    if (!isSpeaking) {
      isSpeaking = true;
      callbacks.onSpeakingStarted();
    }

    const startTimeInSeconds = Math.max(context.currentTime, nextStartTimeInSeconds);
    nextStartTimeInSeconds = startTimeInSeconds + source.durationInSeconds;

    source.setEndedHandler(() => {
      activeSources.delete(source);
      finishIfSilent();
    });
    activeSources.add(source);
    source.start(startTimeInSeconds);
  }

  function clear(): void {
    const wasSpeaking = isSpeaking;
    isSpeaking = false;
    nextStartTimeInSeconds = 0;

    const sources = [...activeSources];
    activeSources.clear();

    for (const source of sources) {
      source.setEndedHandler(null);
      source.stop();
      source.disconnect();
    }

    if (wasSpeaking) {
      callbacks.onSpeakingStopped();
    }
  }

  return { play, clear, close: clear };
}
