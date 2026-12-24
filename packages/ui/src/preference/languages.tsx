import type { ReactElement } from "react";

import { ChoiceGroup } from "@ovr/ui/choice/group";
import type { Choice } from "@ovr/ui/choice/group";
import { detectLanguage } from "@ovr/copilot/preference/language";
import { selectPreferenceMessages } from "@ovr/ui/preference/messages";
import type { LanguageChoice } from "@ovr/copilot/preference/schema";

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
      onSelect={onLanguageChange}
    />
  );
}
