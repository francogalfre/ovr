import { detectLanguage } from "@ovr/copilot/preference/language";
import type { LanguageChoice } from "@ovr/copilot/preference/schema";

export type OptionsMessages = {
  title: string;
  close: string;
  language: string;
  notice: string;
};

const MESSAGES = {
  es: {
    title: "Opciones",
    close: "Cerrar",
    language: "Idioma",
    notice: "Datos y costos",
  },
  en: {
    title: "Options",
    close: "Close",
    language: "Language",
    notice: "Data and costs",
  },
} as const satisfies Record<LanguageChoice, OptionsMessages>;

export function selectOptionsMessages(language: string): OptionsMessages {
  return MESSAGES[detectLanguage(language)];
}
