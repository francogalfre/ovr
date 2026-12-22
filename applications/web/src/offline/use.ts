import { useSyncExternalStore } from "react";

import type { ConnectionSource } from "@/offline/schema";

export function useOnline(source: ConnectionSource): boolean {
  return useSyncExternalStore(source.subscribe, source.isOnline, source.isOnline);
}
