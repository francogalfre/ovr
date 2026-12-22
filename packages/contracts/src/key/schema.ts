import { z } from "zod";

import type { Provider } from "@ovr/contracts/provider/schema";

const API_KEY_PATTERN = /^\S+$/;

const GEMINI_KEY_PREFIXES = ["AQ.", "AIza"] as const;

export const GeminiApiKeySchema = z
  .string()
  .trim()
  .min(1)
  .regex(API_KEY_PATTERN)
  .refine(
    (key) => GEMINI_KEY_PREFIXES.some((prefix) => key.startsWith(prefix)),
    "Gemini API key must start with AQ. or AIza",
  );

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
