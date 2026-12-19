import type { KeyMessages } from "@/key/schema";

const SPANISH_MESSAGES = {
  title: "Tu clave de Gemini",
  introduction: "Ovr usa tu propia clave. Queda en este navegador y solo la recibe Google.",
  label: "Clave de API",
  linkText: "Crear una clave en Google AI Studio",
  spendingNote: "Creá una clave solo para Ovr y poné un límite de gasto.",
  freeTierNote: "En el plan gratuito, Google usa el contenido para mejorar sus productos.",
  rememberLabel: "Recordar en este dispositivo",
  rememberHint: "Si no la marcás, se borra al cerrar la pestaña.",
  submitLabel: "Usar esta clave",
  forgetLabel: "Olvidar clave",
  emptyError: "Pegá tu clave.",
  spacesError: "La clave no puede tener espacios.",
} as const satisfies KeyMessages;

const ENGLISH_MESSAGES = {
  title: "Your Gemini key",
  introduction: "Ovr uses your own key. It stays in this browser and only Google receives it.",
  label: "API key",
  linkText: "Create a key in Google AI Studio",
  spendingNote: "Create a key only for Ovr and set a spending limit on it.",
  freeTierNote: "On the free tier, Google uses the content to improve its products.",
  rememberLabel: "Remember on this device",
  rememberHint: "If you leave it unchecked, it is erased when you close the tab.",
  submitLabel: "Use this key",
  forgetLabel: "Forget key",
  emptyError: "Paste your key.",
  spacesError: "The key cannot contain spaces.",
} as const satisfies KeyMessages;

export function selectKeyMessages(language: string): KeyMessages {
  const normalizedLanguage = language.trim().toLowerCase();

  if (normalizedLanguage.startsWith("en")) {
    return ENGLISH_MESSAGES;
  }

  return SPANISH_MESSAGES;
}
