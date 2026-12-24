import type { Logger } from "@ovr/observability/schema";
import { checkStageSupport } from "@ovr/drawing/solid/support";

import { TOUCH_DEVICE_QUERY } from "@/camera/limits";

let isKnownDevice: boolean | null = null;

export function isRoomDevice(browser: Window, logger: Logger): boolean {
  isKnownDevice ??= canRunRoom(browser, logger);

  return isKnownDevice;
}

export function canRunRoom(browser: Window, logger: Logger): boolean {
  if (!browser.isSecureContext || !browser.matchMedia(TOUCH_DEVICE_QUERY).matches) {
    return false;
  }

  const hasSensors = "DeviceMotionEvent" in browser && "DeviceOrientationEvent" in browser;

  return hasSensors && "WebAssembly" in browser && canDraw(browser, logger);
}

function canDraw(browser: Window, logger: Logger): boolean {
  try {
    checkStageSupport(browser.document.createElement("canvas"));

    return true;
  } catch (error) {
    logger.warn("room.support.failed", {
      reason: error instanceof Error ? error.message : "",
    });

    return false;
  }
}
