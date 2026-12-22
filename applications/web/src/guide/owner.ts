import type { TaskOwnerStores } from "@/guide/schema";

export function clearTaskWhenOwnerChanges(stores: TaskOwnerStores): void {
  const { taskStore, keyStore, preferenceStore } = stores;
  let owner = readOwner(stores);

  function clearOnChange(): void {
    const nextOwner = readOwner(stores);

    if (nextOwner !== owner) {
      owner = nextOwner;
      taskStore.setMachine(null);
    }
  }

  keyStore.subscribe(clearOnChange);
  preferenceStore.subscribe(clearOnChange);
}

function readOwner({ keyStore, preferenceStore }: TaskOwnerStores): string {
  const provider = preferenceStore.getProvider();

  return JSON.stringify([provider, preferenceStore.getLanguage(), keyStore.getKey(provider)]);
}
