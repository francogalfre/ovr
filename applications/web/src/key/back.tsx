import type { ReactElement } from "react";

import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

import { selectKeyMessages } from "@/key/messages";
import { useKey } from "@/key/use";

const PROVIDER_NAMES = { gemini: "Gemini", openai: "OpenAI" } as const;

export type KeyBackButtonProps = {
  store: KeyStore;
  language: string;
  provider: Provider;
  onProviderChange: (provider: Provider) => void;
};

export function KeyBackButton(props: KeyBackButtonProps): ReactElement | null {
  const otherProvider: Provider = props.provider === "gemini" ? "openai" : "gemini";
  const otherKey = useKey(props.store, otherProvider);

  if (otherKey === null) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => props.onProviderChange(otherProvider)}
      className="self-center text-sm text-gris underline underline-offset-4 hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {`${selectKeyMessages(props.language).backLabel} ${PROVIDER_NAMES[otherProvider]}`}
    </button>
  );
}
