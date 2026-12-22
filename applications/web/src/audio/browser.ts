import { readSharedAudioContext } from "@/audio/context";
import { createLevelMeter } from "@/audio/meter";
import { watchVoice } from "@/audio/voice";

export function watchBrowserMicrophone(track: MediaStreamTrack, onSpeech: () => void): () => void {
  return watchVoice({
    meter: createLevelMeter(readSharedAudioContext(), track),
    schedule: (poll, intervalInMilliseconds) => {
      const intervalId = window.setInterval(poll, intervalInMilliseconds);

      return () => window.clearInterval(intervalId);
    },
    onSpeech,
  });
}
