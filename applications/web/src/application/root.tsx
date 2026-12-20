import { useState } from "react";
import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { KeyScreen } from "@/key/screen";
import { keyStore } from "@/key/store";
import { useKey } from "@/key/use";
import { SessionScreen } from "@/session/screen";

export function Root(): ReactElement {
  const [provider, setProvider] = useState<Provider>("gemini");
  const apiKey = useKey(keyStore, provider);
  const language = navigator.language;

  if (apiKey === null) {
    return (
      <KeyScreen
        store={keyStore}
        language={language}
        provider={provider}
        onProviderChange={setProvider}
      />
    );
  }

  return <SessionScreen apiKey={apiKey} provider={provider} language={language} />;
}
