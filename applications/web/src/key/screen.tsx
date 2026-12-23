import type { ReactElement } from "react";

import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

import { KeyFooter } from "@/key/footer";
import { KeyForm } from "@/key/form";
import { selectKeyMessages, selectProviderTitle } from "@/key/messages";
import { KeyNotes } from "@/key/notes";
import type { MemoryPorts } from "@/memory/schema";
import { browserConnection } from "@/offline/connection";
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
    <main className="flex min-h-dvh justify-center bg-umbra px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-corona sm:items-center">
      <section className="w-full max-w-sm">
        <div className="mb-4 flex items-center justify-between gap-4 sm:mb-8">
          <img src="/icon.svg" alt="Ovr" className="size-9" />
          <LanguageControl language={language} onLanguageChange={onLanguageChange} />
        </div>
        <div className="mb-4 empty:hidden">
          <OfflineNotice isOnline={isOnline} language={language} provider={provider} />
        </div>
        <h1 className="text-xl font-medium">{selectProviderTitle(messages, provider)}</h1>
        <p className="mt-2 mb-4 text-sm text-gris">{messages.introduction}</p>

        <ProviderControl
          provider={provider}
          language={language}
          onProviderChange={onProviderChange}
        />
        <KeyNotes language={language} provider={provider} />
        <KeyForm key={provider} store={store} language={language} provider={provider} />

        <KeyFooter
          store={store}
          memory={props.memory}
          language={language}
          provider={provider}
          onProviderChange={onProviderChange}
        />
      </section>
    </main>
  );
}
