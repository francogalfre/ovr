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
      className="pointer-events-auto rounded-full border border-gris/50 bg-umbra px-4 py-2 text-sm text-gris hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {messages.forgetLabel}
    </button>
  );
}
