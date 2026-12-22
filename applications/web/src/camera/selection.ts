import type {
  CameraChoice,
  CameraSelection,
  CameraSelectionEvent,
  CameraStatus,
} from "@/camera/schema";

export function createCameraSelection(current: CameraChoice): CameraSelection {
  return { current, previous: null, status: "starting", hasSwitchFailed: false };
}

export function reduceCameraSelection(
  selection: CameraSelection,
  event: CameraSelectionEvent,
): CameraSelection {
  if (event.type === "switch") {
    return {
      current: event.next,
      previous: selection.current,
      status: "starting",
      hasSwitchFailed: false,
    };
  }

  if (event.type === "dismiss") {
    return { ...selection, hasSwitchFailed: false };
  }

  if (event.type === "reopen") {
    return { ...selection, current: { ...selection.current }, status: "starting" };
  }

  return applyCameraStatus(selection, event.status);
}

function applyCameraStatus(selection: CameraSelection, status: CameraStatus): CameraSelection {
  if (status === "live") {
    return { ...selection, previous: null, status };
  }

  if (status === "starting" || selection.previous === null) {
    return { ...selection, status };
  }

  return {
    current: selection.previous,
    previous: null,
    status: "starting",
    hasSwitchFailed: true,
  };
}
