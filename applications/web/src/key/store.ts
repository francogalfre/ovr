import { KEY_STORAGE_NAMES } from "@ovr/contracts/key/schema";
import { parseApiKey } from "@ovr/contracts/key/schema";
import type {
  KeySaveRequest,
  KeySaveResult,
  KeyStorage,
  KeyStore,
} from "@ovr/contracts/key/schema";
import { ProviderSchema } from "@ovr/contracts/provider/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

export function createKeyStore(storage: KeyStorage | null = null): KeyStore {
  let currentKeys = {
    gemini: readStoredKey(storage, "gemini"),
    openai: readStoredKey(storage, "openai"),
  };
  const listeners = new Set<() => void>();

  function getKey(provider: Provider): string | null {
    return currentKeys[provider];
  }

  function saveKey(request: KeySaveRequest): KeySaveResult {
    const parsedKey = parseApiKey(request.provider, request.apiKey);
    if (!parsedKey.success) {
      return { wasSaved: false, isRemembered: false };
    }

    currentKeys = { ...currentKeys, [request.provider]: parsedKey.data };
    const isRemembered = rememberKey(
      request.provider,
      request.shouldRemember,
      parsedKey.data,
      storage,
    );
    notifyListeners(listeners);
    return { wasSaved: true, isRemembered };
  }

  function forgetKey(): void {
    currentKeys = { gemini: null, openai: null };
    clearStoredKey(storage, "gemini");
    clearStoredKey(storage, "openai");
    notifyListeners(listeners);
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return { getKey, saveKey, forgetKey, subscribe };
}

export const keyStore = createKeyStore(findBrowserStorage());

function rememberKey(
  provider: Provider,
  shouldRemember: boolean,
  apiKey: string,
  storage: KeyStorage | null,
): boolean {
  if (!shouldRemember) {
    clearStoredKey(storage, provider);
    return false;
  }
  return storeKey(storage, provider, apiKey);
}

function readStoredKey(storage: KeyStorage | null, provider: Provider): string | null {
  if (storage === null) {
    return null;
  }
  try {
    const storedKey = storage.getItem(KEY_STORAGE_NAMES[provider]);
    if (storedKey === null) {
      return null;
    }
    const parsedKey = parseApiKey(provider, storedKey);
    return parsedKey.success ? parsedKey.data : null;
  } catch {
    return null;
  }
}

function storeKey(storage: KeyStorage | null, provider: Provider, apiKey: string): boolean {
  if (storage === null) {
    return false;
  }
  try {
    storage.setItem(KEY_STORAGE_NAMES[provider], apiKey);
    return true;
  } catch {
    return false;
  }
}

function clearStoredKey(storage: KeyStorage | null, provider: Provider): void {
  if (storage === null) {
    return;
  }
  try {
    storage.removeItem(KEY_STORAGE_NAMES[provider]);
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

export function isProvider(value: string): value is Provider {
  return ProviderSchema.safeParse(value).success;
}
