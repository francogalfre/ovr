import type { Logger } from "@ovr/observability/schema";

import type { PlayableAudio } from "@/audio/schema";

export function unlockAudioPlayback(audio: PlayableAudio | null, logger: Logger): void {
  if (audio === null) {
    return;
  }

  void audio.play().catch((error: Error) => {
    logger.warn("audio.unlock.failed", { errorName: error.name });
  });
}
