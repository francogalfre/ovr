import type { ReactElement } from "react";

const API_KEY_INPUT_ID = "api-key";
const ERROR_MESSAGE_ID = "key-error";

export type KeyFieldProps = {
  label: string;
  draftKey: string;
  errorMessage: string;
  onDraftKeyChange: (draftKey: string) => void;
};

export function KeyField(props: KeyFieldProps): ReactElement {
  const hasError = props.errorMessage !== "";

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={API_KEY_INPUT_ID} className="text-sm">
        {props.label}
      </label>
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
        className="rounded-md border border-gris/50 bg-umbra px-3 py-2 text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      />
      {hasError && (
        <p id={ERROR_MESSAGE_ID} role="alert" className="text-sm text-corona">
          {props.errorMessage}
        </p>
      )}
    </div>
  );
}
