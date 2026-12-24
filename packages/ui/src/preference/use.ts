import { useSyncExternalStore } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";
import type { LanguageChoice, PreferenceStore } from "@ovr/copilot/preference/schema";

export function useProvider(store: PreferenceStore): Provider {
  return useSyncExternalStore(store.subscribe, store.getProvider, store.getProvider);
}

export function useLanguage(store: PreferenceStore): LanguageChoice {
  return useSyncExternalStore(store.subscribe, store.getLanguage, store.getLanguage);
}
