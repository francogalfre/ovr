import { ApiKeySchema } from "@/key/schema";
import type { KeySaveRequest, KeySaveResult, KeyStorage, KeyStore } from "@/key/schema";

const API_KEY_STORAGE_NAME = "ovr.apiKey";

export function createKeyStore(storage: KeyStorage | null = null): KeyStore {
  let currentKey = readStoredKey(storage);
  const listeners = new Set<() => void>();

  function getKey(): string | null {
    return currentKey;
  }

  function saveKey(request: KeySaveRequest): KeySaveResult {
    const parsedKey = ApiKeySchema.safeParse(request.apiKey);

    if (!parsedKey.success) {
      return { wasSaved: false, isRemembered: false };
    }

    currentKey = parsedKey.data;
    const isRemembered = rememberKey(request.shouldRemember, currentKey, storage);
    notifyListeners(listeners);

    return { wasSaved: true, isRemembered };
  }

  function forgetKey(): void {
    currentKey = null;
    clearStoredKey(storage);
    notifyListeners(listeners);
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    return function unsubscribe(): void {
      listeners.delete(listener);
    };
  }

  return { getKey, saveKey, forgetKey, subscribe };
}

export const keyStore = createKeyStore(findBrowserStorage());

export function getCurrentKey(): string | null {
  return keyStore.getKey();
}

function rememberKey(shouldRemember: boolean, apiKey: string, storage: KeyStorage | null): boolean {
  if (!shouldRemember) {
    clearStoredKey(storage);
    return false;
  }

  return storeKey(storage, apiKey);
}

function readStoredKey(storage: KeyStorage | null): string | null {
  if (storage === null) {
    return null;
  }

  try {
    const storedKey = storage.getItem(API_KEY_STORAGE_NAME);

    if (storedKey === null) {
      return null;
    }

    const parsedKey = ApiKeySchema.safeParse(storedKey);
    return parsedKey.success ? parsedKey.data : null;
  } catch {
    return null;
  }
}

function storeKey(storage: KeyStorage | null, apiKey: string): boolean {
  if (storage === null) {
    return false;
  }

  try {
    storage.setItem(API_KEY_STORAGE_NAME, apiKey);
    return true;
  } catch {
    return false;
  }
}

function clearStoredKey(storage: KeyStorage | null): void {
  if (storage === null) {
    return;
  }

  try {
    storage.removeItem(API_KEY_STORAGE_NAME);
  } catch {
    return;
  }
}

function notifyListeners(listeners: Set<() => void>): void {
  for (const listener of listeners) {
    listener();
  }
}

function findBrowserStorage(): KeyStorage | null {
  try {
    const browserStorage: Storage | undefined = globalThis.localStorage;
    return browserStorage ?? null;
  } catch {
    return null;
  }
}
