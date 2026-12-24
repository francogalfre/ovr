import type { TaskOwner, TaskOwnership, TaskOwnerStores } from "@ovr/copilot/guide/schema";

export function clearTaskWhenOwnerChanges(stores: TaskOwnerStores): TaskOwnership {
  const { taskStore, keyStore, preferenceStore } = stores;
  let owner = readOwner(stores);
  let hasSessionRun = false;

  function clearOnChange(): void {
    const previousOwner = owner;
    owner = readOwner(stores);

    const hasNewSettings = isNewChoice(previousOwner, owner);

    if (isReplacedKey(previousOwner, owner) || (hasNewSettings && hasSessionRun)) {
      taskStore.setMachine(null);
    }

    hasSessionRun &&= !hasNewSettings;
  }

  keyStore.subscribe(clearOnChange);
  preferenceStore.subscribe(clearOnChange);

  return {
    noteSessionStart: () => {
      hasSessionRun = true;
    },
  };
}

function isNewChoice(previous: TaskOwner, next: TaskOwner): boolean {
  return previous.provider !== next.provider || previous.language !== next.language;
}

function isReplacedKey(previous: TaskOwner, next: TaskOwner): boolean {
  const isSameProvider = previous.provider === next.provider;

  return isSameProvider && previous.apiKey !== null && previous.apiKey !== next.apiKey;
}

function readOwner({ keyStore, preferenceStore }: TaskOwnerStores): TaskOwner {
  const provider = preferenceStore.getProvider();

  return { provider, language: preferenceStore.getLanguage(), apiKey: keyStore.getKey(provider) };
}
