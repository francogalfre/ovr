import { detectLanguage } from "@ovr/copilot/preference/language";
import type { LanguageChoice } from "@ovr/copilot/preference/schema";

type FeedbackMessages = {
  linkText: string;
};

const MESSAGES = {
  es: { linkText: "Enviar comentarios" },
  en: { linkText: "Send feedback" },
} as const satisfies Record<LanguageChoice, FeedbackMessages>;

export function selectFeedbackMessages(language: string): FeedbackMessages {
  return MESSAGES[detectLanguage(language)];
}
