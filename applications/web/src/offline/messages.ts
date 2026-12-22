import type { Provider } from "@ovr/contracts/provider/schema";

import type { OfflineMessages } from "@/offline/schema";

const SPANISH_MESSAGES = {
  gemini: "Sin conexión. Ovr necesita internet para hablar con Gemini.",
  openai: "Sin conexión. Ovr necesita internet para hablar con OpenAI.",
} as const satisfies OfflineMessages;

const ENGLISH_MESSAGES = {
  gemini: "No connection. Ovr needs internet to talk to Gemini.",
  openai: "No connection. Ovr needs internet to talk to OpenAI.",
} as const satisfies OfflineMessages;

export function selectOfflineMessage(language: string, provider: Provider): string {
  const messages = language.trim().toLowerCase().startsWith("en")
    ? ENGLISH_MESSAGES
    : SPANISH_MESSAGES;

  return messages[provider];
}
