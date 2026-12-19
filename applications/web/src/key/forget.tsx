import type { ReactElement } from "react";

import { selectKeyMessages } from "@/key/messages";
import type { KeyStore } from "@/key/schema";
import { useKey } from "@/key/use";

export type KeyForgetButtonProps = {
  store: KeyStore;
  language: string;
};

export function KeyForgetButton({ store, language }: KeyForgetButtonProps): ReactElement | null {
  const apiKey = useKey(store);

  if (apiKey === null) {
    return null;
  }

  const messages = selectKeyMessages(language);

  return (
    <button
      type="button"
      onClick={store.forgetKey}
      className="pointer-events-auto text-sm text-gris underline underline-offset-4 hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {messages.forgetLabel}
    </button>
  );
}
