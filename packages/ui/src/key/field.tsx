import type { ReactElement } from "react";

import { FOCUS_CLASS_NAME, MOTION_CLASS_NAME } from "@ovr/ui/button/classes";
import { KeyLink } from "@ovr/ui/key/link";
import type { ProviderLinkMessages } from "@ovr/ui/key/messages";

const API_KEY_INPUT_ID = "api-key";
const ERROR_MESSAGE_ID = "key-error";

const INPUT_CLASS_NAME = `h-12 w-full rounded-full border border-gris bg-umbra px-5 text-base text-corona placeholder:text-sm placeholder:text-gris hover:border-corona/60 ${MOTION_CLASS_NAME} ${FOCUS_CLASS_NAME}`;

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

  return (
    <>
      <div className="mt-3">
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
          className={INPUT_CLASS_NAME}
        />
      </div>
      {hasError && (
        <p
          id={ERROR_MESSAGE_ID}
          role="alert"
          className="mt-2 text-center text-xs leading-4 text-corona"
        >
          {props.errorMessage}
        </p>
      )}
      <KeyLink text={props.link.text} url={props.link.url} />
    </>
  );
}
