import { requestMotionPermission } from "@/room/motion";
import { roomStore } from "@/room/store";

export async function enterRoom(releaseCamera: () => void): Promise<void> {
  const isAllowed = await requestMotionPermission([DeviceMotionEvent, DeviceOrientationEvent]);

  if (!isAllowed) {
    roomStore.turnOff("denied");
    return;
  }

  if (roomStore.getState().isOn) {
    return;
  }

  releaseCamera();
  roomStore.turnOn();
}
