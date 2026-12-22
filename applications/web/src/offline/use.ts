import { useSyncExternalStore } from "react";

import type { ConnectionSource } from "@/offline/schema";

function assumeOnline(): boolean {
  return true;
}

export function useOnline(source: ConnectionSource): boolean {
  return useSyncExternalStore(source.subscribe, source.isOnline, assumeOnline);
}
