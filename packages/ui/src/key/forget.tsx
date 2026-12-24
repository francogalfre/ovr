import type { ReactElement } from "react";

import { handsStore } from "@ovr/drawing/hands/store";
import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import { ROW_CLASS_NAME } from "@ovr/ui/button/classes";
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
    <button type="button" onClick={forget} className={ROW_CLASS_NAME}>
      {messages.forgetLabel}
    </button>
  );
}
