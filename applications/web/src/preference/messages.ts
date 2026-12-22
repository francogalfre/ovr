import type { LanguageChoice } from "@/preference/schema";
import { detectLanguage } from "@/preference/language";

type PreferenceMessages = {
  providerLegend: string;
  languageLegend: string;
};

const MESSAGES = {
  es: { providerLegend: "Proveedor", languageLegend: "Idioma" },
  en: { providerLegend: "Provider", languageLegend: "Language" },
} as const satisfies Record<LanguageChoice, PreferenceMessages>;

export function selectPreferenceMessages(language: string): PreferenceMessages {
  return MESSAGES[detectLanguage(language)];
}
