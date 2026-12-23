import type { ReactElement } from "react";

import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

import { KeyBackButton } from "@/key/back";
import { FeedbackLink } from "@/feedback/link";
import { KeyForm } from "@/key/form";
import { selectKeyMessages, selectPrivacyNote, selectProviderTitle } from "@/key/messages";
import { KeyNotes } from "@/key/notes";
import { browserConnection } from "@/offline/connection";
import { MemoryButton } from "@/memory/button";
import type { MemoryPorts } from "@/memory/schema";
import { OfflineNotice } from "@/offline/notice";
import { useOnline } from "@/offline/use";
import { LanguageControl } from "@/preference/languages";
import { ProviderControl } from "@/preference/providers";
import type { LanguageChoice } from "@/preference/schema";

export type KeyScreenProps = {
  store: KeyStore;
  memory: MemoryPorts;
  language: string;
  provider: Provider;
  onProviderChange: (provider: Provider) => void;
  onLanguageChange: (language: LanguageChoice) => void;
};

export function KeyScreen(props: KeyScreenProps): ReactElement {
  const { store, language, provider, onProviderChange, onLanguageChange } = props;
  const isOnline = useOnline(browserConnection);
  const messages = selectKeyMessages(language);
  return (
    <main className="flex min-h-dvh items-center justify-center bg-umbra p-6 text-corona">
      <section className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-between gap-4">
          <img src="/icon.svg" alt="Ovr" className="size-9" />
          <LanguageControl language={language} onLanguageChange={onLanguageChange} />
        </div>
        <div className="mb-6 empty:hidden">
          <OfflineNotice isOnline={isOnline} language={language} provider={provider} />
        </div>
        <h1 className="text-2xl font-medium">{selectProviderTitle(messages, provider)}</h1>
        <p className="mt-3 mb-8 text-gris">{messages.introduction}</p>

        <ProviderControl
          provider={provider}
          language={language}
          variant="wide"
          onProviderChange={onProviderChange}
        />
        <p className="mt-4 text-sm text-gris">{selectPrivacyNote(messages, provider)}</p>
        <KeyNotes language={language} provider={provider} />
        <KeyForm key={provider} store={store} language={language} provider={provider} />

        <div className="mt-6 flex flex-wrap gap-2">
          <MemoryButton ports={props.memory} language={language} />
          <FeedbackLink provider={provider} language={language} />
        </div>

        <KeyBackButton
          store={store}
          language={language}
          provider={provider}
          onProviderChange={onProviderChange}
        />
      </section>
    </main>
  );
}
