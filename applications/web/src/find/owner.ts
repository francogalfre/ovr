import type { KeyStore } from "@ovr/contracts/key/schema";

import type { SearchStore } from "@/find/schema";

export function resetSearchWhenKeyChanges(searchStore: SearchStore, keyStore: KeyStore): void {
  let keys = readKeys(keyStore);

  keyStore.subscribe(() => {
    const nextKeys = readKeys(keyStore);

    if (nextKeys !== keys) {
      keys = nextKeys;
      searchStore.reset();
    }
  });
}

function readKeys(keyStore: KeyStore): string {
  return JSON.stringify([keyStore.getKey("gemini"), keyStore.getKey("openai")]);
}
