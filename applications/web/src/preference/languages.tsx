import type { ReactElement } from "react";

import { ChoiceGroup } from "@/choice/group";
import type { Choice } from "@/choice/group";
import { detectLanguage } from "@/preference/language";
import { selectPreferenceMessages } from "@/preference/messages";
import type { LanguageChoice } from "@/preference/schema";

const LANGUAGE_CHOICES: readonly Choice<LanguageChoice>[] = [
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
];

export type LanguageControlProps = {
  language: string;
  onLanguageChange: (language: LanguageChoice) => void;
};

export function LanguageControl({
  language,
  onLanguageChange,
}: LanguageControlProps): ReactElement {
  return (
    <ChoiceGroup
      legend={selectPreferenceMessages(language).languageLegend}
      name="language"
      choices={LANGUAGE_CHOICES}
      selected={detectLanguage(language)}
      variant="compact"
      onSelect={onLanguageChange}
    />
  );
}
