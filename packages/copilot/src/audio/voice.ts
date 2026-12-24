import {
  VOICE_LEVEL_THRESHOLD,
  VOICE_LOUD_POLL_COUNT,
  VOICE_POLL_IN_MILLISECONDS,
} from "@ovr/copilot/audio/limits";
import type { VoiceWatchRequest } from "@ovr/copilot/audio/schema";

export function watchVoice(request: VoiceWatchRequest): () => void {
  const { meter, schedule, onSpeech } = request;
  let loudPollCount = 0;

  const cancel = schedule(() => {
    loudPollCount = meter.readLevel() < VOICE_LEVEL_THRESHOLD ? 0 : loudPollCount + 1;

    if (loudPollCount >= VOICE_LOUD_POLL_COUNT) {
      onSpeech();
    }
  }, VOICE_POLL_IN_MILLISECONDS);

  return function stopWatchingVoice(): void {
    cancel();
    meter.close();
  };
}
