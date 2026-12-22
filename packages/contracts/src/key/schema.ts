import { z } from "zod";

import type { Provider } from "@ovr/contracts/provider/schema";

const API_KEY_PATTERN = /^\S+$/;

export const GeminiApiKeySchema = z
  .string()
  .trim()
  .min(1)
  .regex(API_KEY_PATTERN)
  .refine((key) => key.startsWith("AIza"), "Gemini API key must start with AIza");

export const OpenAIApiKeySchema = z
  .string()
  .trim()
  .min(1)
  .regex(API_KEY_PATTERN)
  .refine((key) => key.startsWith("sk-"), "OpenAI API key must start with sk-");

export function parseApiKey(provider: Provider, apiKey: string) {
  return provider === "gemini"
    ? GeminiApiKeySchema.safeParse(apiKey)
    : OpenAIApiKeySchema.safeParse(apiKey);
}

export const KEY_STORAGE_NAMES = {
  gemini: "ovr.apiKey.gemini",
  openai: "ovr.apiKey.openai",
} as const;

export type KeyStorage = {
  getItem: (name: string) => string | null;
  setItem: (name: string, value: string) => void;
  removeItem: (name: string) => void;
};

export type KeySaveRequest = {
  provider: Provider;
  apiKey: string;
  shouldRemember: boolean;
};

export type KeySaveResult = {
  wasSaved: boolean;
  isRemembered: boolean;
};

export type KeyStore = {
  getKey: (provider: Provider) => string | null;
  saveKey: (request: KeySaveRequest) => KeySaveResult;
  forgetKey: () => void;
  subscribe: (listener: () => void) => () => void;
};
