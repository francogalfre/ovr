import type { LiveVideoSource } from "@/camera/schema";

export function isShowingLiveVideo(videoElement: LiveVideoSource | null): boolean {
  const source = videoElement?.srcObject ?? null;

  if (source === null || !("getVideoTracks" in source)) {
    return false;
  }

  return source.getVideoTracks().some((track) => track.readyState === "live" && !track.muted);
}
