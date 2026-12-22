import { useState } from "react";
import type { FormEvent, ReactElement } from "react";

import { parseApiKey } from "@ovr/contracts/key/schema";
import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

import { describeKeyError } from "@/key/error";
import { KeyField } from "@/key/field";
import { selectKeyMessages } from "@/key/messages";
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
    <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-5">
      <KeyField
        label={messages.label}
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
        className="rounded-md bg-corona px-4 py-3 font-medium text-umbra hover:bg-corona/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      >
        {messages.submitLabel}
      </button>
    </form>
  );
}
