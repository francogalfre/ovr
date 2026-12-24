import { useEffect, useReducer, useRef, useState } from "react";

import { handsStore } from "@ovr/drawing/hands/store";
import { drawingStore } from "@ovr/drawing/overlay/store";
import { dropCameraDrawings } from "@ovr/copilot/session/drop";

import { chooseInitialCamera, chooseNextCamera } from "@/camera/choose";
import { listCameraIds } from "@/camera/devices";
import { readCameraFacing } from "@/camera/facing";
import { retryWhenVisible, watchCameraTrack } from "@/camera/recover";
import { SWITCH_FAILURE_NOTICE_IN_MILLISECONDS, TOUCH_DEVICE_QUERY } from "@/camera/limits";
import { createCameraSelection, reduceCameraSelection } from "@/camera/selection";
import type { CameraChoice, CameraSelectionEvent, CameraStatus } from "@/camera/schema";
import type { SessionCamera } from "@/session/schema";

export function useSessionCamera(): SessionCamera {
  const [isCameraEnabled, setIsCameraEnabled] = useState(true);
  const state = useCameraState();
  const { cameraTrack, selection, dispatch } = state;
  const cameraIds = useCameraIds(cameraTrack);
  const isInterrupted = useCameraRecovery(cameraTrack, dispatch);
  useFailedCameraRetry(selection.status, dispatch);
  const facing = readCameraFacing(cameraTrack, selection.current.facing);
  useDismissedNotice(selection.hasSwitchFailed, dispatch);

  function releaseCamera(): void {
    state.leaveCamera();
    dropCameraDrawings(drawingStore);
    handsStore.forgetShow();
  }

  function switchCamera(beforeRelease?: (next: CameraChoice) => void): void {
    if (cameraTrack === null) {
      return;
    }

    const next = chooseNextCamera(cameraTrack.getSettings(), cameraIds, facing);

    beforeRelease?.(next);
    releaseCamera();
    dispatch({ type: "switch", next });
  }

  return {
    hasCamera: cameraTrack !== null,
    canSwitchCamera: cameraIds.length > 1,
    isCameraEnabled,
    isCameraInterrupted: isInterrupted,
    isMirrored: facing !== "environment",
    cameraTrack,
    cameraChoice: selection.current,
    cameraStatus: selection.status,
    hasSwitchFailed: selection.hasSwitchFailed,
    updateCameraTrack: state.updateCameraTrack,
    reportCameraStatus: state.reportCameraStatus,
    switchCamera,
    releaseCamera,
    toggleCamera: () => setIsCameraEnabled((isEnabled) => !isEnabled),
    readCameraGeneration: state.readCameraGeneration,
    isCameraStarting: state.isCameraStarting,
  };
}

function useCameraState() {
  const [cameraTrack, setCameraTrack] = useState<MediaStreamTrack | null>(null);
  const [selection, dispatch] = useReducer(reduceCameraSelection, null, openingSelection);
  const liveness = useRef({ generation: 0, isStarting: true });
  const [ports] = useState(() => ({
    updateCameraTrack: (track: MediaStreamTrack | null): void => {
      liveness.current.generation += track === null ? 0 : 1;
      setCameraTrack(track);
    },
    reportCameraStatus: (status: CameraStatus): void => {
      liveness.current.isStarting = status === "starting";
      dispatch({ type: "status", status });
    },
  }));

  function leaveCamera(): void {
    liveness.current.generation += 1;
    liveness.current.isStarting = true;
  }

  return {
    ...ports,
    cameraTrack,
    selection,
    dispatch,
    leaveCamera,
    readCameraGeneration: () => liveness.current.generation,
    isCameraStarting: () => liveness.current.isStarting,
  };
}

function useCameraRecovery(
  cameraTrack: MediaStreamTrack | null,
  dispatch: (event: CameraSelectionEvent) => void,
): boolean {
  const [interruptedTrack, setInterruptedTrack] = useState<MediaStreamTrack | null>(null);

  useEffect(
    function recoverLostCamera() {
      if (cameraTrack === null) {
        return;
      }

      return watchCameraTrack({
        track: cameraTrack,
        document,
        readTime: () => performance.now(),
        reopen: () => dispatch({ type: "reopen" }),
        giveUp: () => dispatch({ type: "status", status: "failed" }),
        reportInterruption: (isInterrupted) =>
          setInterruptedTrack(isInterrupted ? cameraTrack : null),
      });
    },
    [cameraTrack, dispatch],
  );

  return cameraTrack !== null && interruptedTrack === cameraTrack;
}

function useFailedCameraRetry(
  status: CameraStatus,
  dispatch: (event: CameraSelectionEvent) => void,
): void {
  useEffect(
    function retryFailedCameraOnReturn() {
      if (status === "failed") {
        return retryWhenVisible({ document, reopen: () => dispatch({ type: "reopen" }) });
      }
    },
    [status, dispatch],
  );
}

function useDismissedNotice(
  hasSwitchFailed: boolean,
  dispatch: (event: CameraSelectionEvent) => void,
): void {
  useEffect(
    function hideSwitchFailureAfterAWhile() {
      if (!hasSwitchFailed) {
        return;
      }

      const timerId = window.setTimeout(
        () => dispatch({ type: "dismiss" }),
        SWITCH_FAILURE_NOTICE_IN_MILLISECONDS,
      );

      return () => window.clearTimeout(timerId);
    },
    [hasSwitchFailed, dispatch],
  );
}

function openingSelection(): ReturnType<typeof createCameraSelection> {
  const isTouchDevice = window.matchMedia(TOUCH_DEVICE_QUERY).matches;

  return createCameraSelection(chooseInitialCamera(isTouchDevice));
}

function useCameraIds(cameraTrack: MediaStreamTrack | null): readonly string[] {
  const [cameraIds, setCameraIds] = useState<readonly string[]>([]);

  useEffect(
    function countCamerasOncePermitted() {
      if (cameraTrack !== null) {
        void listCameraIds(navigator.mediaDevices).then(setCameraIds);
      }
    },
    [cameraTrack],
  );

  return cameraIds;
}
