import type { ReactElement } from "react";

import { handsStore } from "@ovr/drawing/hands/store";
import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import { selectKeyMessages } from "@ovr/ui/key/messages";
import { useKey } from "@ovr/ui/key/use";

export type KeyForgetButtonProps = {
  store: KeyStore;
  language: string;
  provider: Provider;
  onForgotten?: () => void;
};

export function KeyForgetButton({
  store,
  language,
  provider,
  onForgotten,
}: KeyForgetButtonProps): ReactElement | null {
  const apiKey = useKey(store, provider);

  if (apiKey === null) {
    return null;
  }

  const messages = selectKeyMessages(language);

  function forget(): void {
    store.forgetKey();
    handsStore.forgetShow();
    onForgotten?.();
  }

  return (
    <button
      type="button"
      onClick={forget}
      className="pointer-events-auto flex min-h-12 w-full items-center rounded-none text-left text-sm text-corona hover:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {messages.forgetLabel}
    </button>
  );
}
