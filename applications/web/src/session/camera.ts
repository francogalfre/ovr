import { useEffect, useReducer, useRef, useState } from "react";

import { chooseInitialCamera, chooseNextCamera } from "@/camera/choose";
import { listCameraIds } from "@/camera/devices";
import { SWITCH_FAILURE_NOTICE_IN_MILLISECONDS, TOUCH_DEVICE_QUERY } from "@/camera/limits";
import { createCameraSelection, reduceCameraSelection } from "@/camera/selection";
import type { CameraSelectionEvent, CameraStatus } from "@/camera/schema";
import { drawingStore } from "@/overlay/store";
import { dropCameraDrawings } from "@/session/drop";
import type { SessionCamera } from "@/session/schema";

export function useSessionCamera(): SessionCamera {
  const [cameraTrack, updateCameraTrack] = useState<MediaStreamTrack | null>(null);
  const [isCameraEnabled, setIsCameraEnabled] = useState(true);
  const [selection, dispatch] = useReducer(reduceCameraSelection, null, openingSelection);
  const generation = useRef(0);
  const [reportCameraStatus] = useState(
    () => (status: CameraStatus) => dispatch({ type: "status", status }),
  );
  const cameraIds = useCameraIds(cameraTrack);
  useDismissedNotice(selection.hasSwitchFailed, dispatch);
  const facingMode = cameraTrack?.getSettings().facingMode ?? selection.current.facing;

  function switchCamera(): void {
    if (cameraTrack === null) {
      return;
    }

    generation.current += 1;
    dropCameraDrawings(drawingStore);
    dispatch({ type: "switch", next: chooseNextCamera(cameraTrack.getSettings(), cameraIds) });
  }

  return {
    hasCamera: cameraTrack !== null,
    canSwitchCamera: cameraIds.length > 1,
    isCameraEnabled,
    isMirrored: facingMode !== "environment",
    cameraTrack,
    cameraChoice: selection.current,
    cameraStatus: selection.status,
    hasSwitchFailed: selection.hasSwitchFailed,
    updateCameraTrack,
    reportCameraStatus,
    switchCamera,
    toggleCamera: () => setIsCameraEnabled((isEnabled) => !isEnabled),
    readCameraGeneration: () => generation.current,
  };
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
