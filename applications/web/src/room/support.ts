import { TOUCH_DEVICE_QUERY } from "@/camera/limits";
import { checkStageSupport } from "@/solid/support";

export function canRunRoom(browser: Window): boolean {
  if (!browser.isSecureContext || !browser.matchMedia(TOUCH_DEVICE_QUERY).matches) {
    return false;
  }

  const hasSensors = "DeviceMotionEvent" in browser && "DeviceOrientationEvent" in browser;

  return hasSensors && "WebAssembly" in browser && canDraw(browser);
}

function canDraw(browser: Window): boolean {
  try {
    checkStageSupport(browser.document.createElement("canvas"));

    return true;
  } catch {
    return false;
  }
}
