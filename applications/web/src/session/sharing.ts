import { useEffect, useRef, useState } from "react";

import type { CameraTimers, CameraVideoControls } from "@/camera/schema";
import { shareCameraVideo } from "@/camera/video";
import type { CameraSharing, CameraSharingRequest } from "@/session/schema";

const BROWSER_TIMERS: CameraTimers = {
  scheduleTimeout: (callback, delay) => window.setTimeout(callback, delay),
  cancelTimeout: (timerId) => window.clearTimeout(timerId),
};

export function useCameraSharing(request: CameraSharingRequest): CameraSharing {
  const { track, isCameraEnabled, isSessionActive } = request;
  const [pausedTrack, setPausedTrack] = useState<MediaStreamTrack | null>(null);
  const activeControls = useRef<CameraVideoControls | null>(null);

  function recordActivity(): void {
    activeControls.current?.recordQuestion();
  }

  useEffect(
    function pauseVideoWhenHiddenOrIdle() {
      if (!isSessionActive || track === null) {
        return;
      }

      const controls = shareCameraVideo({
        track,
        document,
        timers: BROWSER_TIMERS,
        reportCameraTrack: (shared) => setPausedTrack(shared === null ? track : null),
      });
      activeControls.current = controls;

      return () => {
        activeControls.current = null;
        controls.close();
        setPausedTrack(null);
      };
    },
    [track, isSessionActive],
  );

  const isCameraPaused = isSessionActive && track !== null && pausedTrack === track;

  return {
    sharedTrack: isCameraEnabled && !isCameraPaused ? track : null,
    isCameraPaused,
    recordActivity,
  };
}
