import type { ReactElement } from "react";

import { KeyScreen } from "@/key/screen";
import { keyStore } from "@/key/store";
import { useKey } from "@/key/use";
import { memoryPorts } from "@/memory/client";
import { buildLanguageTag } from "@/preference/language";
import { preferenceStore } from "@/preference/store";
import { useLanguage, useProvider } from "@/preference/use";
import { SessionScreen } from "@/session/screen";

export function Root(): ReactElement {
  const provider = useProvider(preferenceStore);
  const languageChoice = useLanguage(preferenceStore);
  const apiKey = useKey(keyStore, provider);
  const language = buildLanguageTag(languageChoice, navigator.language);

  if (apiKey === null) {
    return (
      <KeyScreen
        store={keyStore}
        memory={memoryPorts}
        language={language}
        provider={provider}
        onProviderChange={preferenceStore.saveProvider}
        onLanguageChange={preferenceStore.saveLanguage}
      />
    );
  }

  return (
    <SessionScreen
      key={provider}
      apiKey={apiKey}
      provider={provider}
      language={language}
      onProviderChange={preferenceStore.saveProvider}
      onLanguageChange={preferenceStore.saveLanguage}
    />
  );
}
