import type { KeyStore } from "@ovr/contracts/key/schema";
import type { SearchStore } from "@ovr/copilot/find/schema";
import type { MemoryStore } from "@ovr/copilot/memory/schema";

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

export function endSearchWhenMemoryIsErased(
  searchStore: SearchStore,
  memoryStore: Pick<MemoryStore, "getSnapshot" | "subscribe">,
): void {
  let wasErasing = false;

  memoryStore.subscribe(() => {
    const { isErasing } = memoryStore.getSnapshot();

    if (isErasing && !wasErasing) {
      searchStore.cancel();
      searchStore.forgetView();
    }

    wasErasing = isErasing;
  });
}

function readKeys(keyStore: KeyStore): string {
  return JSON.stringify([keyStore.getKey("gemini"), keyStore.getKey("openai")]);
}
