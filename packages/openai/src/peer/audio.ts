import type { RemoteAudio } from "@ovr/openai/peer/schema";

export function playRemoteAudio(audio: RemoteAudio): void {
  if (audio.element === null) {
    return;
  }

  audio.element.srcObject = audio.stream;
  void audio.element.play().catch((error: Error) => {
    audio.logger.warn("openai.audio.play.failed", { message: error.message });
  });
}

export function releaseRemoteAudio(audio: RemoteAudio): void {
  if (audio.element !== null && audio.element.srcObject === audio.stream) {
    audio.element.srcObject = null;
  }
}
