import type { ReactElement } from "react";

import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

import { selectKeyMessages } from "@/key/messages";
import { useKey } from "@/key/use";

export type KeyForgetButtonProps = {
  store: KeyStore;
  language: string;
  provider: Provider;
};

export function KeyForgetButton({
  store,
  language,
  provider,
}: KeyForgetButtonProps): ReactElement | null {
  const apiKey = useKey(store, provider);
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
