import { z } from "zod";

import type { Provider } from "@ovr/contracts/provider/schema";

export const LanguageChoiceSchema = z.enum(["es", "en"]);

export type LanguageChoice = z.infer<typeof LanguageChoiceSchema>;

export type PreferenceStorage = {
  getItem: (name: string) => string | null;
  setItem: (name: string, value: string) => void;
  removeItem: (name: string) => void;
};

export type PreferenceStoreRequest = {
  storage: PreferenceStorage | null;
  browserLanguage: string;
};

export type PreferenceStore = {
  getProvider: () => Provider;
  getLanguage: () => LanguageChoice;
  saveProvider: (provider: Provider) => void;
  saveLanguage: (language: LanguageChoice) => void;
  reset: () => void;
  subscribe: (listener: () => void) => () => void;
};
