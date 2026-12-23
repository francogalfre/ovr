import type { Provider } from "@ovr/contracts/provider/schema";

export type KeyMessages = {
  title: string;
  openaiTitle: string;
  introduction: string;
  label: string;
  backLabel: string;
  geminiLinkText: string;
  openaiLinkText: string;
  spendingNote: string;
  geminiCostNote: string;
  geminiPrivacyNote: string;
  openaiPrivacyNote: string;
  geminiTermsSummary: string;
  openaiTermsSummary: string;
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
  introduction:
    "Apuntá la cámara y preguntá: Ovr responde por voz y te lo marca. Tu clave queda en este navegador y solo la recibe el proveedor.",
  label: "Clave de API",
  backLabel: "Volver a",
  geminiLinkText: "Crear una clave en Google AI Studio",
  openaiLinkText: "Crear una clave en OpenAI",
  spendingNote: "Creá una clave solo para Ovr y ponele un límite de gasto.",
  geminiCostNote: "Gemini tiene un plan gratuito con un cupo diario chico.",
  geminiPrivacyNote:
    "Tu cámara, tu voz y tus textos van directo a Google. En el plan gratuito, Google puede usarlos para mejorar sus productos y puede revisarlos una persona. En el plan pago solo los guarda un tiempo para detectar abusos. No muestres ni digas nada privado. Google pide ser mayor de 18.",
  openaiPrivacyNote:
    "Tu cámara, tu voz y tus textos van directo a OpenAI. No entrena con ellos salvo que lo actives, pero puede guardarlos 30 días o más y revisarlos por abuso. La sesión se cobra por minuto.",
  geminiTermsSummary:
    "Tu cámara, voz y textos van a Google, que en el plan gratuito puede usarlos y hacerlos ver por personas. Desde los 18 años.",
  openaiTermsSummary:
    "Tu cámara, voz y textos van a OpenAI, que cobra por minuto y puede guardarlos 30 días o más.",
  rememberLabel: "Recordar en este dispositivo",
  rememberHint: "Si no lo marcás, se borra al cerrar la pestaña.",
  submitLabel: "Usar esta clave",
  forgetLabel: "Olvidar claves",
  emptyError: "Pegá tu clave.",
  spacesError: "La clave no puede tener espacios.",
  geminiPrefixError: "La clave de Gemini debe empezar con AQ. o AIza.",
  openaiPrefixError: "La clave de OpenAI debe empezar con sk-.",
} as const satisfies KeyMessages;

const ENGLISH_MESSAGES = {
  title: "Your Gemini key",
  openaiTitle: "Your OpenAI key",
  introduction:
    "Point your camera and ask: Ovr answers by voice and marks it. Your key stays in this browser and only the provider receives it.",
  label: "API key",
  backLabel: "Back to",
  geminiLinkText: "Create a key in Google AI Studio",
  openaiLinkText: "Create a key in OpenAI",
  spendingNote: "Create a key only for Ovr and set a spending limit on it.",
  geminiCostNote: "Gemini has a free plan with a small daily quota.",
  geminiPrivacyNote:
    "Your camera, voice and text go straight to Google. On the free plan, Google may use them to improve its products and a person may review them. On a paid plan it only keeps them for a while to detect abuse. Do not show or say anything private. Google requires you to be 18 or older.",
  openaiPrivacyNote:
    "Your camera, voice and text go straight to OpenAI. It does not train on them unless you opt in, but may keep them 30 days or more and review them for abuse. The session is billed per minute.",
  geminiTermsSummary:
    "Your camera, voice and text go to Google. On the free plan it may use them and people may see them. Ages 18 and up.",
  openaiTermsSummary:
    "Your camera, voice and text go to OpenAI, which bills per minute and may keep them 30 days or more.",
  rememberLabel: "Remember on this device",
  rememberHint: "If you leave it unchecked, it is erased when you close the tab.",
  submitLabel: "Use this key",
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

export function selectProviderTitle(messages: KeyMessages, provider: Provider): string {
  return provider === "openai" ? messages.openaiTitle : messages.title;
}

export function selectPrivacyNote(messages: KeyMessages, provider: Provider): string {
  return provider === "openai" ? messages.openaiPrivacyNote : messages.geminiPrivacyNote;
}

export function selectTermsSummary(messages: KeyMessages, provider: Provider): string {
  return provider === "openai" ? messages.openaiTermsSummary : messages.geminiTermsSummary;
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
