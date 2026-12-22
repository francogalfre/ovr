import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import type { CameraTimers, CameraVideoControls } from "@/camera/schema";
import { shareCameraVideo } from "@/camera/video";
import type { CameraSharing, CameraSharingRequest } from "@/session/schema";

const BROWSER_TIMERS: CameraTimers = {
  scheduleTimeout: (callback, delay) => window.setTimeout(callback, delay),
  cancelTimeout: (timerId) => window.clearTimeout(timerId),
};

export function useCameraSharing(request: CameraSharingRequest): CameraSharing {
  const { track, isCameraEnabled, isSessionActive } = request;
  const { pausedTrack, recordActivity } = useVideoControls(request);
  const isCameraPaused = isSessionActive && track !== null && pausedTrack === track;
  const isShared = isCameraEnabled && !isCameraPaused && !request.isCameraInterrupted;

  return { sharedTrack: isShared ? track : null, isCameraPaused, recordActivity };
}

function useVideoControls(request: CameraSharingRequest) {
  const { track, isSessionActive } = request;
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

  useSpeakingHold(activeControls, request);

  return { pausedTrack, recordActivity };
}

function useSpeakingHold(
  activeControls: RefObject<CameraVideoControls | null>,
  request: CameraSharingRequest,
): void {
  const { track, isSessionActive, isSpeaking } = request;

  useEffect(
    function keepLookingWhileOvrSpeaks() {
      if (isSessionActive && track !== null) {
        activeControls.current?.setSpeaking(isSpeaking);
      }
    },
    [activeControls, isSpeaking, track, isSessionActive],
  );
}
