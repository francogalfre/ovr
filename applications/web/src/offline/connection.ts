import type { ConnectionSource } from "@/offline/schema";

function isBrowserOnline(): boolean {
  return globalThis.navigator?.onLine ?? true;
}

function subscribeToConnection(listener: () => void): () => void {
  globalThis.addEventListener("online", listener);
  globalThis.addEventListener("offline", listener);

  return () => {
    globalThis.removeEventListener("online", listener);
    globalThis.removeEventListener("offline", listener);
  };
}

export const browserConnection: ConnectionSource = {
  isOnline: isBrowserOnline,
  subscribe: subscribeToConnection,
};
