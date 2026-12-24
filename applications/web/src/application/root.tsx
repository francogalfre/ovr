import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { debugLogs } from "@/debug/client";
import { HomeScreen } from "@/application/home/screen";
import { keyStore } from "@/key/store";
import { useKey } from "@/key/use";
import { memoryPorts } from "@/memory/client";
import { buildLanguageTag } from "@/preference/language";
import { preferenceStore } from "@/preference/store";
import { useLanguage, useProvider } from "@/preference/use";
import type { BrowserSessionLaunch } from "@/session/schema";
import { SessionScreen } from "@/session/screen";

export function Root(): ReactElement {
  const provider = useProvider(preferenceStore);
  const languageChoice = useLanguage(preferenceStore);
  const apiKey = useKey(keyStore, provider);
  const language = buildLanguageTag(languageChoice, navigator.language);
  const [launch, setLaunch] = useState<BrowserSessionLaunch | null>(null);
  const [isSessionOpen, setIsSessionOpen] = useState(false);
  const isShowingSession = apiKey !== null && isSessionOpen && launch !== null;

  useEffect(
    function setDocumentLanguage() {
      document.documentElement.lang = language;
    },
    [language],
  );

  function startSession(nextLaunch: BrowserSessionLaunch): void {
    setLaunch(nextLaunch);
    setIsSessionOpen(true);
  }

  function closeSession(): void {
    setLaunch(null);
    setIsSessionOpen(false);
  }

  return (
    <div key={isShowingSession ? "session" : "home"} className="fade">
      {isShowingSession ? (
        <SessionScreen
          key={provider}
          apiKey={apiKey}
          provider={provider}
          language={language}
          launch={launch}
          onClose={closeSession}
        />
      ) : (
        <HomeScreen
          key={provider}
          store={keyStore}
          memory={memoryPorts}
          logs={debugLogs}
          language={language}
          provider={provider}
          onProviderChange={preferenceStore.saveProvider}
          onLanguageChange={preferenceStore.saveLanguage}
          onStarted={startSession}
        />
      )}
    </div>
  );
}
