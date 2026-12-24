import { ProviderSchema } from "@ovr/contracts/provider/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import { findBrowserStorage } from "@ovr/copilot/preference/storage";
import { detectLanguage } from "@ovr/copilot/preference/language";
import { LanguageChoiceSchema } from "@ovr/copilot/preference/schema";
import type {
  LanguageChoice,
  PreferenceStorage,
  PreferenceStore,
  PreferenceStoreRequest,
} from "@ovr/copilot/preference/schema";

const PROVIDER_STORAGE_NAME = "ovr.provider";

const LANGUAGE_STORAGE_NAME = "ovr.language";

const DEFAULT_PROVIDER: Provider = "gemini";

export function createPreferenceStore(request: PreferenceStoreRequest): PreferenceStore {
  const { storage, browserLanguage } = request;
  const storedProvider = ProviderSchema.safeParse(readPreference(storage, PROVIDER_STORAGE_NAME));
  const storedLanguage = LanguageChoiceSchema.safeParse(
    readPreference(storage, LANGUAGE_STORAGE_NAME),
  );
  let provider: Provider = storedProvider.data ?? DEFAULT_PROVIDER;
  let language: LanguageChoice = storedLanguage.data ?? detectLanguage(browserLanguage);
  const listeners = new Set<() => void>();

  return {
    getProvider: () => provider,
    getLanguage: () => language,
    saveProvider: (nextProvider) => {
      provider = nextProvider;
      writePreference(storage, PROVIDER_STORAGE_NAME, nextProvider);
      notifyListeners(listeners);
    },
    saveLanguage: (nextLanguage) => {
      language = nextLanguage;
      writePreference(storage, LANGUAGE_STORAGE_NAME, nextLanguage);
      notifyListeners(listeners);
    },
    reset: () => {
      provider = DEFAULT_PROVIDER;
      language = detectLanguage(browserLanguage);
      removePreference(storage, PROVIDER_STORAGE_NAME);
      removePreference(storage, LANGUAGE_STORAGE_NAME);
      notifyListeners(listeners);
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const preferenceStore = createPreferenceStore({
  storage: findBrowserStorage(),
  browserLanguage: globalThis.navigator?.language ?? "",
});

function readPreference(storage: PreferenceStorage | null, name: string): string | null {
  try {
    return storage?.getItem(name) ?? null;
  } catch {
    return null;
  }
}

function writePreference(storage: PreferenceStorage | null, name: string, value: string): void {
  try {
    storage?.setItem(name, value);
  } catch {
    return;
  }
}

function removePreference(storage: PreferenceStorage | null, name: string): void {
  try {
    storage?.removeItem(name);
  } catch {
    return;
  }
}

function notifyListeners(listeners: Set<() => void>): void {
  for (const listener of listeners) {
    listener();
  }
}
