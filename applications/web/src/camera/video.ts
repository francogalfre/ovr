import { CAMERA_IDLE_IN_MILLISECONDS } from "@/camera/limits";
import type { CameraVideoControls, CameraVideoRequest, CameraVideoState } from "@/camera/schema";

export function shareCameraVideo<Track>(request: CameraVideoRequest<Track>): CameraVideoControls {
  const idleTimeoutInMilliseconds =
    request.idleTimeoutInMilliseconds ?? CAMERA_IDLE_IN_MILLISECONDS;
  const state: CameraVideoState = {
    isClosed: false,
    isCameraEnabled: true,
    isCameraIdle: false,
    isSpeaking: false,
    hasReportedTrack: false,
    isTrackShared: false,
    timeoutId: undefined,
  };

  function handleVisibilityChange(): void {
    updateVisibility(request, state, idleTimeoutInMilliseconds);
  }

  request.document.addEventListener("visibilitychange", handleVisibilityChange);
  restartIdleTimeout(request, state, idleTimeoutInMilliseconds);
  reportTrackIfNeeded(request, state);

  return {
    setCameraEnabled: (isEnabled: boolean) => {
      updateCameraEnabled(request, state, idleTimeoutInMilliseconds, isEnabled);
    },
    recordQuestion: () => {
      updateQuestion(request, state, idleTimeoutInMilliseconds);
    },
    setSpeaking: (isSpeaking: boolean) => {
      state.isSpeaking = isSpeaking;
      updateQuestion(request, state, idleTimeoutInMilliseconds);
    },
    close: () => {
      closeCameraVideo(request, state, handleVisibilityChange);
    },
  };
}

function canShareTrack<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
): boolean {
  return (
    !state.isClosed && state.isCameraEnabled && !request.document.hidden && !state.isCameraIdle
  );
}

function reportTrackIfNeeded<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
): void {
  const shouldShareTrack = canShareTrack(request, state);

  if (state.hasReportedTrack && shouldShareTrack === state.isTrackShared) {
    return;
  }

  state.hasReportedTrack = true;
  state.isTrackShared = shouldShareTrack;
  request.reportCameraTrack(shouldShareTrack ? request.track : null);
}

function cancelIdleTimeout<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
): void {
  if (state.timeoutId === undefined) {
    return;
  }

  request.timers.cancelTimeout(state.timeoutId);
  state.timeoutId = undefined;
}

function createIdleTimeoutHandler<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
): () => void {
  return () => {
    state.timeoutId = undefined;
    state.isCameraIdle = true;
    reportTrackIfNeeded(request, state);
  };
}

function restartIdleTimeout<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
  idleTimeoutInMilliseconds: number,
): void {
  cancelIdleTimeout(request, state);
  state.isCameraIdle = false;

  const isTimerNeeded = !state.isClosed && state.isCameraEnabled && !state.isSpeaking;

  if (!isTimerNeeded || request.document.hidden) {
    return;
  }

  state.timeoutId = request.timers.scheduleTimeout(
    createIdleTimeoutHandler(request, state),
    idleTimeoutInMilliseconds,
  );
}

function updateVisibility<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
  idleTimeoutInMilliseconds: number,
): void {
  if (request.document.hidden) {
    cancelIdleTimeout(request, state);
  } else {
    restartIdleTimeout(request, state, idleTimeoutInMilliseconds);
  }

  reportTrackIfNeeded(request, state);
}

function updateCameraEnabled<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
  idleTimeoutInMilliseconds: number,
  isEnabled: boolean,
): void {
  state.isCameraEnabled = isEnabled;

  if (isEnabled) {
    restartIdleTimeout(request, state, idleTimeoutInMilliseconds);
  } else {
    cancelIdleTimeout(request, state);
  }

  reportTrackIfNeeded(request, state);
}

function updateQuestion<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
  idleTimeoutInMilliseconds: number,
): void {
  restartIdleTimeout(request, state, idleTimeoutInMilliseconds);
  reportTrackIfNeeded(request, state);
}

function closeCameraVideo<Track>(
  request: CameraVideoRequest<Track>,
  state: CameraVideoState,
  handleVisibilityChange: () => void,
): void {
  if (state.isClosed) {
    return;
  }

  state.isClosed = true;
  cancelIdleTimeout(request, state);
  reportTrackIfNeeded(request, state);
  request.document.removeEventListener("visibilitychange", handleVisibilityChange);
}
