const SERVICE_WORKER_PATH = "/sw.js";

export function registerOfflineWorker(): void {
  if (!import.meta.env.PROD) {
    return;
  }

  if (!("serviceWorker" in navigator)) {
    return;
  }

  void navigator.serviceWorker.register(SERVICE_WORKER_PATH);
}
