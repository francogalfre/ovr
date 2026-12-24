import { useSyncExternalStore } from "react";

import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

export function useKey(store: KeyStore, provider: Provider): string | null {
  return useSyncExternalStore(
    store.subscribe,
    () => store.getKey(provider),
    () => store.getKey(provider),
  );
}
