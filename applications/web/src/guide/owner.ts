import type { TaskOwner, TaskOwnerStores } from "@/guide/schema";

export function clearTaskWhenOwnerChanges(stores: TaskOwnerStores): void {
  const { taskStore, keyStore, preferenceStore } = stores;
  let owner = readOwner(stores);

  function clearOnChange(): void {
    const previousOwner = owner;
    owner = readOwner(stores);

    if (isReplacedOwner(previousOwner, owner)) {
      taskStore.setMachine(null);
    }
  }

  keyStore.subscribe(clearOnChange);
  preferenceStore.subscribe(clearOnChange);
}

function isReplacedOwner(previous: TaskOwner, next: TaskOwner): boolean {
  const hasNewSettings = previous.provider !== next.provider || previous.language !== next.language;
  const hasNewKey = previous.apiKey !== null && previous.apiKey !== next.apiKey;

  return hasNewSettings || hasNewKey;
}

function readOwner({ keyStore, preferenceStore }: TaskOwnerStores): TaskOwner {
  const provider = preferenceStore.getProvider();

  return { provider, language: preferenceStore.getLanguage(), apiKey: keyStore.getKey(provider) };
}
