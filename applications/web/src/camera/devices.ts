import type { CameraList } from "@/camera/schema";

export async function listCameraIds(cameraList: CameraList): Promise<string[]> {
  const devices = await cameraList.enumerateDevices();

  return devices.filter((device) => device.kind === "videoinput").map((device) => device.deviceId);
}
