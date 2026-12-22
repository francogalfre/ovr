import type { CameraChoice, CameraFacing, CameraSettings } from "@/camera/schema";

export function chooseInitialCamera(isTouchDevice: boolean): CameraChoice {
  return { facing: isTouchDevice ? "environment" : "user", deviceId: null, isExact: false };
}

export function chooseNextCamera(
  settings: CameraSettings,
  cameraIds: readonly string[],
  currentFacing: CameraFacing,
): CameraChoice {
  if (settings.facingMode === "environment") {
    return { facing: "user", deviceId: null, isExact: true };
  }

  if (settings.facingMode === "user") {
    return { facing: "environment", deviceId: null, isExact: true };
  }

  const currentIndex = cameraIds.indexOf(settings.deviceId ?? "");
  const deviceId = cameraIds[(currentIndex + 1) % cameraIds.length] ?? null;

  const facing = currentFacing === "user" ? "environment" : "user";

  return { facing, deviceId, isExact: true };
}
