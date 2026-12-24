import { debugLogs } from "@ovr/copilot/debug/client";

const SERVICE_WORKER_PATH = "/sw.js";

export function registerOfflineWorker(): void {
  if (!import.meta.env.PROD) {
    return;
  }

  if (!("serviceWorker" in navigator)) {
    return;
  }

  navigator.serviceWorker.register(SERVICE_WORKER_PATH).catch((error: Error) => {
    debugLogs.logger("offline").warn("offline.registration.failed", { reason: error.message });
  });
}
