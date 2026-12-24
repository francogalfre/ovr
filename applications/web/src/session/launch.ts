import { readSharedAudioContext } from "@/audio/context";
import { readAudioPlayer } from "@/audio/player";
import { TOUCH_DEVICE_QUERY } from "@/camera/limits";
import { debugLogs } from "@/debug/client";
import { prepareSession } from "@/session/prepare";
import type { BrowserSessionLaunch } from "@/session/schema";

export function prepareBrowserSession(): BrowserSessionLaunch {
  const mediaDevices = window.isSecureContext ? navigator.mediaDevices : undefined;

  return prepareSession({
    cameraDevices: mediaDevices,
    microphoneDevices: mediaDevices,
    isTouchDevice: window.matchMedia(TOUCH_DEVICE_QUERY).matches,
    audio: readAudioPlayer(),
    context: readSharedAudioContext(),
    logger: debugLogs.logger("audio"),
  });
}
