import type { CameraFacing, LabeledCameraTrack } from "@/camera/schema";

const REAR_LABEL_PATTERN = /back|rear|trasera|posterior|environment/i;
const FRONT_LABEL_PATTERN = /front|frontal|face|user/i;

export function readCameraFacing(
  track: LabeledCameraTrack | null,
  chosenFacing: CameraFacing,
): CameraFacing {
  if (track === null) {
    return chosenFacing;
  }

  const { facingMode } = track.getSettings();

  if (facingMode === "user" || facingMode === "environment") {
    return facingMode;
  }

  return readFacingFromLabel(track.label) ?? chosenFacing;
}

function readFacingFromLabel(label: string): CameraFacing | null {
  if (REAR_LABEL_PATTERN.test(label)) {
    return "environment";
  }

  return FRONT_LABEL_PATTERN.test(label) ? "user" : null;
}
