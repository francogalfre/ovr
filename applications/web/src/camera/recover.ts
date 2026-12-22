import { SHORT_LIVED_TRACK_IN_MILLISECONDS } from "@/camera/limits";
import type { CameraFailureWatchRequest, CameraWatchRequest } from "@/camera/schema";

const ENDED_STATE = "ended";

export function watchCameraTrack(request: CameraWatchRequest): () => void {
  const { track, document, readTime, reopen, giveUp, reportInterruption } = request;
  const openedAt = readTime();
  let hasAskedToReopen = false;

  function reopenIfEnded(): void {
    if (track.readyState !== ENDED_STATE || document.hidden || hasAskedToReopen) {
      return;
    }

    hasAskedToReopen = true;

    if (readTime() - openedAt < SHORT_LIVED_TRACK_IN_MILLISECONDS) {
      giveUp();
      return;
    }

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

export function retryWhenVisible({ document, reopen }: CameraFailureWatchRequest): () => void {
  function reopenIfVisible(): void {
    if (!document.hidden) {
      reopen();
    }
  }

  document.addEventListener("visibilitychange", reopenIfVisible);

  return () => document.removeEventListener("visibilitychange", reopenIfVisible);
}
