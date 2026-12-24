import { readSharedAudioContext } from "@ovr/copilot/audio/context";
import { readAudioPlayer } from "@ovr/copilot/audio/player";
import { debugLogs } from "@ovr/copilot/debug/client";

import { TOUCH_DEVICE_QUERY } from "@/camera/limits";
import { readRoomKeeper } from "@/room/conversation";
import { requestMotionPermission } from "@/room/motion";
import { isRoomDevice } from "@/room/support";
import { prepareSession } from "@/session/prepare";
import type { BrowserSessionLaunch } from "@/session/schema";

export function prepareBrowserSession(): BrowserSessionLaunch {
  const mediaDevices = window.isSecureContext ? navigator.mediaDevices : undefined;

  return prepareSession({
    cameraDevices: mediaDevices,
    microphoneDevices: mediaDevices,
    isTouchDevice: window.matchMedia(TOUCH_DEVICE_QUERY).matches,
    startRoom: selectRoomStart(),
    audio: readAudioPlayer(),
    context: readSharedAudioContext(),
    logger: debugLogs.logger("audio"),
  });
}

function selectRoomStart(): (() => void) | null {
  const logger = debugLogs.logger("room");
  const keeper = readRoomKeeper();

  if (keeper.isDenied() || !isRoomDevice(window, logger)) {
    return null;
  }

  return () => {
    keeper.begin(requestMotionPermission([DeviceMotionEvent, DeviceOrientationEvent], logger));
  };
}
