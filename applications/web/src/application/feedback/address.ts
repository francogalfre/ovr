import type { Provider } from "@ovr/contracts/provider/schema";

import type { FeedbackRequest } from "@/application/feedback/schema";
import { detectLanguage } from "@/preference/language";
import type { LanguageChoice } from "@/preference/schema";

const FEEDBACK_FORM_ADDRESS = "https://github.com/francogalfre/ovr/issues/new";

const FEEDBACK_TEMPLATE_NAME = "feedback.yml";

const PROVIDER_NAMES = {
  gemini: "Gemini",
  openai: "OpenAI",
} as const satisfies Record<Provider, string>;

const LANGUAGE_NAMES = {
  es: "Spanish",
  en: "English",
} as const satisfies Record<LanguageChoice, string>;

export function buildFeedbackAddress({ provider, language }: FeedbackRequest): string {
  const query = new URLSearchParams({
    template: FEEDBACK_TEMPLATE_NAME,
    provider: PROVIDER_NAMES[provider],
    language: LANGUAGE_NAMES[detectLanguage(language)],
  });

  return `${FEEDBACK_FORM_ADDRESS}?${query.toString()}`;
}
