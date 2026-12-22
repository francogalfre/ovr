import { readSharedAudioContext } from "@/audio/context";
import { createLevelMeter } from "@/audio/meter";
import type { LevelMeter } from "@/audio/schema";
import { watchVoice } from "@/audio/voice";
import { debugLogs } from "@/debug/client";

export function watchBrowserMicrophone(track: MediaStreamTrack, onSpeech: () => void): () => void {
  const meter = openMeter(track);

  if (meter === null) {
    return () => {};
  }

  return watchVoice({
    meter,
    schedule: (poll, intervalInMilliseconds) => {
      const intervalId = window.setInterval(poll, intervalInMilliseconds);

      return () => window.clearInterval(intervalId);
    },
    onSpeech,
  });
}

function openMeter(track: MediaStreamTrack): LevelMeter | null {
  try {
    return createLevelMeter(readSharedAudioContext(), track);
  } catch {
    debugLogs.logger("audio").warn("audio.meter.unavailable", {});

    return null;
  }
}
