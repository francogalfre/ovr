import { useState } from "react";
import type { FormEvent, ReactElement } from "react";

import { parseApiKey } from "@ovr/contracts/key/schema";
import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

import { describeKeyError } from "@/key/error";
import { KeyField } from "@/key/field";
import { selectKeyMessages, selectProviderLinkMessages } from "@/key/messages";
import { KeyRemember } from "@/key/remember";

export type KeyFormProps = {
  store: KeyStore;
  language: string;
  provider: Provider;
};

export function KeyForm({ store, language, provider }: KeyFormProps): ReactElement {
  const messages = selectKeyMessages(language);
  const [draftKey, setDraftKey] = useState("");
  const [shouldRemember, setShouldRemember] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const parsedKey = parseApiKey(provider, draftKey);

    if (!parsedKey.success) {
      setErrorMessage(describeKeyError(draftKey, provider, messages));
      return;
    }

    setErrorMessage("");
    store.saveKey({ provider, apiKey: parsedKey.data, shouldRemember });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-1 flex flex-col gap-3">
      <KeyField
        label={messages.label}
        link={selectProviderLinkMessages(messages, provider)}
        draftKey={draftKey}
        errorMessage={errorMessage}
        onDraftKeyChange={setDraftKey}
      />
      <KeyRemember
        label={messages.rememberLabel}
        hint={messages.rememberHint}
        isChecked={shouldRemember}
        onCheckedChange={setShouldRemember}
      />

      <button
        type="submit"
        className="mt-1 h-12 rounded-full bg-corona px-4 font-medium text-umbra hover:bg-corona/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      >
        {messages.submitLabel}
      </button>
    </form>
  );
}
