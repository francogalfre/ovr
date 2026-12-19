import { z } from "zod";

const API_KEY_PATTERN = /^\S+$/;

export const ApiKeySchema = z.string().trim().min(1).regex(API_KEY_PATTERN);

export type ApiKey = z.infer<typeof ApiKeySchema>;

export type KeyStorage = {
  getItem: (name: string) => string | null;
  setItem: (name: string, value: string) => void;
  removeItem: (name: string) => void;
};

export type KeySaveRequest = {
  apiKey: string;
  shouldRemember: boolean;
};

export type KeySaveResult = {
  wasSaved: boolean;
  isRemembered: boolean;
};

export type KeyStore = {
  getKey: () => string | null;
  saveKey: (request: KeySaveRequest) => KeySaveResult;
  forgetKey: () => void;
  subscribe: (listener: () => void) => () => void;
};

export type KeyMessages = {
  title: string;
  introduction: string;
  label: string;
  linkText: string;
  spendingNote: string;
  freeTierNote: string;
  rememberLabel: string;
  rememberHint: string;
  submitLabel: string;
  forgetLabel: string;
  emptyError: string;
  spacesError: string;
};
