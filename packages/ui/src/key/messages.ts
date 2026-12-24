import type { Provider } from "@ovr/contracts/provider/schema";

export type KeyMessages = {
  tagline: string;
  label: string;
  geminiPlaceholder: string;
  openaiPlaceholder: string;
  geminiGetOne: string;
  openaiGetOne: string;
  rememberLabel: string;
  startLabel: string;
  changeKeyLabel: string;
  geminiCatch: string;
  openaiCatch: string;
  moreLabel: string;
  spendingNote: string;
  geminiCostNote: string;
  geminiPrivacyNote: string;
  openaiPrivacyNote: string;
  forgetLabel: string;
  emptyError: string;
  spacesError: string;
  geminiPrefixError: string;
  openaiPrefixError: string;
};

const SPANISH_MESSAGES = {
  tagline: "Apuntá la cámara y preguntá. Ovr te dibuja qué hacer.",
  label: "Clave de API",
  geminiPlaceholder: "Pegá tu clave de Gemini",
  openaiPlaceholder: "Pegá tu clave de OpenAI",
  geminiGetOne: "Conseguir una clave de Gemini",
  openaiGetOne: "Conseguir una clave de OpenAI",
  rememberLabel: "Recordar en este dispositivo",
  startLabel: "Empezar",
  changeKeyLabel: "Cambiar clave",
  geminiCatch: "Gratis: Google puede usar lo que enviás. +18.",
  openaiCatch: "OpenAI te cobra por minuto.",
  moreLabel: "Más",
  spendingNote: "Creá una clave solo para Ovr y ponele un límite de gasto.",
  geminiCostNote: "Gemini tiene un plan gratuito con un cupo diario chico.",
  geminiPrivacyNote:
    "Tu cámara, tu voz y tus textos van directo a Google. En el plan gratuito, Google puede usarlos para mejorar sus productos y puede revisarlos una persona. En el plan pago solo los guarda un tiempo para detectar abusos. No muestres ni digas nada privado. Google pide ser mayor de 18.",
  openaiPrivacyNote:
    "Tu cámara, tu voz y tus textos van directo a OpenAI. No entrena con ellos salvo que lo actives, pero puede guardarlos 30 días o más y revisarlos por abuso. La sesión se cobra por minuto.",
  forgetLabel: "Olvidar claves",
  emptyError: "Pegá tu clave.",
  spacesError: "La clave no puede tener espacios.",
  geminiPrefixError: "La clave de Gemini debe empezar con AQ. o AIza.",
  openaiPrefixError: "La clave de OpenAI debe empezar con sk-.",
} as const satisfies KeyMessages;

const ENGLISH_MESSAGES = {
  tagline: "Point your camera and ask. Ovr draws what to do.",
  label: "API key",
  geminiPlaceholder: "Paste your Gemini key",
  openaiPlaceholder: "Paste your OpenAI key",
  geminiGetOne: "Get a Gemini key",
  openaiGetOne: "Get an OpenAI key",
  rememberLabel: "Remember on this device",
  startLabel: "Start",
  changeKeyLabel: "Change key",
  geminiCatch: "Free: Google may use what you send. 18+.",
  openaiCatch: "OpenAI charges you per minute.",
  moreLabel: "More",
  spendingNote: "Create a key only for Ovr and set a spending limit on it.",
  geminiCostNote: "Gemini has a free plan with a small daily quota.",
  geminiPrivacyNote:
    "Your camera, voice and text go straight to Google. On the free plan, Google may use them to improve its products and a person may review them. On a paid plan it only keeps them for a while to detect abuse. Do not show or say anything private. Google requires you to be 18 or older.",
  openaiPrivacyNote:
    "Your camera, voice and text go straight to OpenAI. It does not train on them unless you opt in, but may keep them 30 days or more and review them for abuse. The session is billed per minute.",
  forgetLabel: "Forget keys",
  emptyError: "Paste your key.",
  spacesError: "The key cannot contain spaces.",
  geminiPrefixError: "Gemini keys must start with AQ. or AIza.",
  openaiPrefixError: "OpenAI keys must start with sk-.",
} as const satisfies KeyMessages;

export function selectKeyMessages(language: string): KeyMessages {
  const normalizedLanguage = language.trim().toLowerCase();

  if (normalizedLanguage.startsWith("en")) {
    return ENGLISH_MESSAGES;
  }

  return SPANISH_MESSAGES;
}

export function selectCatch(messages: KeyMessages, provider: Provider): string {
  return provider === "openai" ? messages.openaiCatch : messages.geminiCatch;
}

export function selectPlaceholder(messages: KeyMessages, provider: Provider): string {
  return provider === "openai" ? messages.openaiPlaceholder : messages.geminiPlaceholder;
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
    return { text: messages.openaiGetOne, url: "https://platform.openai.com/api-keys" };
  }

  return { text: messages.geminiGetOne, url: "https://aistudio.google.com/apikey" };
}
