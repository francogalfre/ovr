import type { CameraStatus } from "@/camera/schema";

export const CAMERA_STATUS_MESSAGES = {
  starting: "Allow the camera to start.",
  live: "",
  denied: "Ovr needs the camera to see what you see. Allow it in the browser settings.",
  failed: "The camera did not start. Check that no other app is using it.",
} as const satisfies Record<CameraStatus, string>;
