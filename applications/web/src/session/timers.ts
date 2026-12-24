import type { CameraTimers } from "@/camera/schema";

export const BROWSER_TIMERS: CameraTimers = {
  scheduleTimeout: (callback, delay) => window.setTimeout(callback, delay),
  cancelTimeout: (timerId) => window.clearTimeout(timerId),
};
