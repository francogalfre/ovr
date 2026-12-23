import type { ReactElement } from "react";

import { LanguageControl } from "@/preference/languages";
import type { LanguageChoice } from "@/preference/schema";

export type KeyMastheadProps = {
  language: string;
  onLanguageChange: (language: LanguageChoice) => void;
};

export function KeyMasthead({ language, onLanguageChange }: KeyMastheadProps): ReactElement {
  return (
    <div className="mb-4 flex items-center justify-between gap-4 sm:mb-8">
      <img src="/icon.svg" alt="Ovr" className="size-9" />
      <LanguageControl language={language} onLanguageChange={onLanguageChange} />
    </div>
  );
}
