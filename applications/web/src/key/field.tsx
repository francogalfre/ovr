import type { ReactElement } from "react";

import type { ProviderLinkMessages } from "@/key/messages";

const API_KEY_INPUT_ID = "api-key";
const ERROR_MESSAGE_ID = "key-error";

export type KeyFieldProps = {
  label: string;
  link: ProviderLinkMessages;
  draftKey: string;
  errorMessage: string;
  onDraftKeyChange: (draftKey: string) => void;
};

export function KeyField(props: KeyFieldProps): ReactElement {
  const hasError = props.errorMessage !== "";

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <label htmlFor={API_KEY_INPUT_ID} className="text-sm">
          {props.label}
        </label>
        <a
          href={props.link.url}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 items-center rounded-full text-sm text-corona underline underline-offset-4 hover:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
        >
          {props.link.text}
        </a>
      </div>
      <input
        id={API_KEY_INPUT_ID}
        name="apiKey"
        type="password"
        value={props.draftKey}
        onChange={(event) => props.onDraftKeyChange(event.target.value)}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        aria-invalid={hasError}
        aria-describedby={hasError ? ERROR_MESSAGE_ID : undefined}
        className="h-12 rounded-full border border-gris bg-umbra px-4 text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      />
      {hasError && (
        <p id={ERROR_MESSAGE_ID} role="alert" className="text-sm text-corona">
          {props.errorMessage}
        </p>
      )}
    </div>
  );
}
