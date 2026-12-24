import type { ReactElement } from "react";

import { KeyLink } from "@ovr/ui/key/link";
import type { ProviderLinkMessages } from "@ovr/ui/key/messages";

const API_KEY_INPUT_ID = "api-key";
const ERROR_MESSAGE_ID = "key-error";

export type KeyFieldProps = {
  label: string;
  placeholder: string;
  link: ProviderLinkMessages;
  draftKey: string;
  errorMessage: string;
  onDraftKeyChange: (draftKey: string) => void;
};

export function KeyField(props: KeyFieldProps): ReactElement {
  const hasError = props.errorMessage !== "";
  const isEmpty = props.draftKey === "";

  return (
    <>
      <div className="relative mt-3">
        <label htmlFor={API_KEY_INPUT_ID} className="sr-only">
          {props.label}
        </label>
        <input
          id={API_KEY_INPUT_ID}
          name="apiKey"
          type="password"
          value={props.draftKey}
          placeholder={props.placeholder}
          onChange={(event) => props.onDraftKeyChange(event.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={hasError}
          aria-describedby={hasError ? ERROR_MESSAGE_ID : undefined}
          className="h-12 w-full rounded-full border border-gris bg-umbra pr-24 pl-4 text-base text-corona placeholder:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
        />
        {isEmpty && <KeyLink text={props.link.text} url={props.link.url} />}
      </div>
      {hasError && (
        <p id={ERROR_MESSAGE_ID} role="alert" className="mt-1 text-[13px] leading-4 text-corona">
          {props.errorMessage}
        </p>
      )}
    </>
  );
}
