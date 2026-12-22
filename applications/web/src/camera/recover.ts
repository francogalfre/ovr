import type { CameraWatchRequest } from "@/camera/schema";

const ENDED_STATE = "ended";

export function watchCameraTrack(request: CameraWatchRequest): () => void {
  const { track, document, reopen, reportInterruption } = request;
  let hasAskedToReopen = false;

  function reopenIfEnded(): void {
    if (track.readyState !== ENDED_STATE || document.hidden || hasAskedToReopen) {
      return;
    }

    hasAskedToReopen = true;
    reopen();
  }

  function handleMute(): void {
    reportInterruption(true);
  }

  function handleUnmute(): void {
    reportInterruption(false);
  }

  track.addEventListener("ended", reopenIfEnded);
  track.addEventListener("mute", handleMute);
  track.addEventListener("unmute", handleUnmute);
  document.addEventListener("visibilitychange", reopenIfEnded);
  reportInterruption(track.muted);
  reopenIfEnded();

  return function stopWatchingCameraTrack(): void {
    track.removeEventListener("ended", reopenIfEnded);
    track.removeEventListener("mute", handleMute);
    track.removeEventListener("unmute", handleUnmute);
    document.removeEventListener("visibilitychange", reopenIfEnded);
  };
}
