import type { ReactElement } from "react";

import { KeyScreen } from "@/key/screen";
import { keyStore } from "@/key/store";
import { useKey } from "@/key/use";
import { SessionScreen } from "@/session/screen";

export function Root(): ReactElement {
  const apiKey = useKey(keyStore);
  const language = navigator.language;

  if (apiKey === null) {
    return <KeyScreen store={keyStore} language={language} />;
  }

  return <SessionScreen apiKey={apiKey} language={language} />;
}
