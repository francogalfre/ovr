import type { AudioUnlockRequest } from "@ovr/copilot/audio/schema";

export function unlockAudioPlayback<Stream>(request: AudioUnlockRequest<Stream>): void {
  const { audio, context, logger } = request;

  function reportFailure(error: Error): void {
    logger.warn("audio.unlock.failed", { errorName: error.name });
  }

  void context.resume().catch(reportFailure);

  if (audio === null) {
    return;
  }

  audio.srcObject = context.createMediaStreamDestination().stream;
  void audio.play().catch(reportFailure);
}
