import type { Provider } from "@ovr/contracts/provider/schema";

export type KeyMessages = {
  title: string;
  openaiTitle: string;
  introduction: string;
  label: string;
  providerLabel: string;
  geminiProviderLabel: string;
  openaiProviderLabel: string;
  geminiLinkText: string;
  openaiLinkText: string;
  spendingNote: string;
  freeTierNote: string;
  rememberLabel: string;
  rememberHint: string;
  submitLabel: string;
  forgetLabel: string;
  emptyError: string;
  spacesError: string;
  geminiPrefixError: string;
  openaiPrefixError: string;
};

const SPANISH_MESSAGES = {
  title: "Tu clave de Gemini",
  openaiTitle: "Tu clave de OpenAI",
  introduction: "Ovr usa tu propia clave. Queda en este navegador y solo la recibe el proveedor.",
  label: "Clave de API",
  providerLabel: "Proveedor",
  geminiProviderLabel: "Gemini",
  openaiProviderLabel: "OpenAI",
  geminiLinkText: "Crear una clave en Google AI Studio",
  openaiLinkText: "Crear una clave en OpenAI",
  spendingNote: "Crea una clave solo para Ovr y ponle un limite de gasto.",
  freeTierNote:
    "En el plan gratuito, el proveedor puede usar el contenido para mejorar sus productos.",
  rememberLabel: "Recordar en este dispositivo",
  rememberHint: "Si no la marcas, se borra al cerrar la pestana.",
  submitLabel: "Usar esta clave",
  forgetLabel: "Olvidar claves",
  emptyError: "Pega tu clave.",
  spacesError: "La clave no puede tener espacios.",
  geminiPrefixError: "La clave de Gemini debe empezar con AIza.",
  openaiPrefixError: "La clave de OpenAI debe empezar con sk-.",
} as const satisfies KeyMessages;

const ENGLISH_MESSAGES = {
  title: "Your Gemini key",
  openaiTitle: "Your OpenAI key",
  introduction:
    "Ovr uses your own key. It stays in this browser and only the provider receives it.",
  label: "API key",
  providerLabel: "Provider",
  geminiProviderLabel: "Gemini",
  openaiProviderLabel: "OpenAI",
  geminiLinkText: "Create a key in Google AI Studio",
  openaiLinkText: "Create a key in OpenAI",
  spendingNote: "Create a key only for Ovr and set a spending limit on it.",
  freeTierNote: "On the free tier, the provider may use the content to improve its products.",
  rememberLabel: "Remember on this device",
  rememberHint: "If you leave it unchecked, it is erased when you close the tab.",
  submitLabel: "Use this key",
  forgetLabel: "Forget keys",
  emptyError: "Paste your key.",
  spacesError: "The key cannot contain spaces.",
  geminiPrefixError: "Gemini keys must start with AIza.",
  openaiPrefixError: "OpenAI keys must start with sk-.",
} as const satisfies KeyMessages;

export function selectKeyMessages(language: string): KeyMessages {
  const normalizedLanguage = language.trim().toLowerCase();
  if (normalizedLanguage.startsWith("en")) {
    return ENGLISH_MESSAGES;
  }
  return SPANISH_MESSAGES;
}

export function selectProviderTitle(messages: KeyMessages, provider: Provider): string {
  return provider === "openai" ? messages.openaiTitle : messages.title;
}

export type ProviderLinkMessages = {
  text: string;
  url: string;
};

export function selectProviderLinkMessages(
  messages: KeyMessages,
  provider: Provider,
): ProviderLinkMessages {
  if (provider === "openai") {
    return { text: messages.openaiLinkText, url: "https://platform.openai.com/api-keys" };
  }
  return { text: messages.geminiLinkText, url: "https://aistudio.google.com/apikey" };
}
