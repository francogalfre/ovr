import { useState } from "react";
import type { FormEvent, ReactElement } from "react";

import { selectKeyMessages } from "@/key/messages";
import { ApiKeySchema } from "@/key/schema";
import type { KeyMessages, KeyStore } from "@/key/schema";

const AI_STUDIO_KEY_URL = "https://aistudio.google.com/apikey";
const API_KEY_INPUT_ID = "api-key";
const REMEMBER_KEY_INPUT_ID = "remember-key";
const ERROR_MESSAGE_ID = "key-error";

export type KeyScreenProps = {
  store: KeyStore;
  language: string;
};

export function KeyScreen({ store, language }: KeyScreenProps): ReactElement {
  const messages = selectKeyMessages(language);
  const [draftKey, setDraftKey] = useState("");
  const [shouldRemember, setShouldRemember] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const parsedKey = ApiKeySchema.safeParse(draftKey);

    if (!parsedKey.success) {
      setErrorMessage(describeKeyError(draftKey, messages));
      return;
    }

    setErrorMessage("");
    store.saveKey({ apiKey: parsedKey.data, shouldRemember });
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-umbra p-6 text-corona">
      <section className="w-full max-w-md">
        <img src="/icon.svg" alt="Ovr" className="mb-8 size-9" />
        <h1 className="text-2xl font-medium">{messages.title}</h1>
        <p className="mt-3 text-gris">{messages.introduction}</p>

        <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor={API_KEY_INPUT_ID} className="text-sm">
              {messages.label}
            </label>
            <input
              id={API_KEY_INPUT_ID}
              name="apiKey"
              type="password"
              value={draftKey}
              onChange={(event) => setDraftKey(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              aria-invalid={errorMessage !== ""}
              aria-describedby={errorMessage === "" ? undefined : ERROR_MESSAGE_ID}
              className="rounded-md border border-gris/50 bg-umbra px-3 py-2 text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
            />
            {errorMessage !== "" && (
              <p id={ERROR_MESSAGE_ID} role="alert" className="text-sm text-corona">
                {errorMessage}
              </p>
            )}
          </div>

          <label htmlFor={REMEMBER_KEY_INPUT_ID} className="flex items-start gap-3 text-sm">
            <input
              id={REMEMBER_KEY_INPUT_ID}
              name="shouldRemember"
              type="checkbox"
              checked={shouldRemember}
              onChange={(event) => setShouldRemember(event.target.checked)}
              className="mt-0.5 size-4 accent-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
            />
            <span className="flex flex-col gap-1">
              <span>{messages.rememberLabel}</span>
              <span className="text-gris">{messages.rememberHint}</span>
            </span>
          </label>

          <button
            type="submit"
            className="rounded-md bg-corona px-4 py-3 font-medium text-umbra hover:bg-corona/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
          >
            {messages.submitLabel}
          </button>
        </form>

        <div className="mt-6 flex flex-col gap-2 text-sm text-gris">
          <p>{messages.spendingNote}</p>
          <p>{messages.freeTierNote}</p>
          <p>
            <a
              href={AI_STUDIO_KEY_URL}
              target="_blank"
              rel="noreferrer"
              className="text-corona underline underline-offset-4 hover:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
            >
              {messages.linkText}
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}

function describeKeyError(rawKey: string, messages: KeyMessages): string {
  if (rawKey.trim().length === 0) {
    return messages.emptyError;
  }

  return messages.spacesError;
}
