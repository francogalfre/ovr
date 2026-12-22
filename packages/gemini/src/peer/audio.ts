import type { RemoteAudio } from "@ovr/gemini/peer/schema";

export function playRemoteAudio(audio: RemoteAudio): void {
  audio.element.srcObject = audio.stream;
  void audio.element.play().catch((error: Error) => {
    audio.logger.warn("gemini.audio.play.failed", { errorName: error.name });
  });
}
