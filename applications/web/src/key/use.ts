import { useSyncExternalStore } from "react";

import type { KeyStore } from "@/key/schema";

export function useKey(store: KeyStore): string | null {
  return useSyncExternalStore(store.subscribe, store.getKey, store.getKey);
}
