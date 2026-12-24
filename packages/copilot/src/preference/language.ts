import type { LanguageChoice } from "@ovr/copilot/preference/schema";

export function detectLanguage(browserLanguage: string): LanguageChoice {
  return browserLanguage.trim().toLowerCase().startsWith("es") ? "es" : "en";
}

export function buildLanguageTag(choice: LanguageChoice, browserLanguage: string): string {
  const [primaryLanguage] = browserLanguage.trim().toLowerCase().split("-");

  return primaryLanguage === choice ? browserLanguage.trim() : choice;
}
