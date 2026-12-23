import type { ReactElement } from "react";

import type { ProviderLinkMessages } from "@/key/messages";

export function KeyLink({ text, url }: ProviderLinkMessages): ReactElement {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-11 items-center rounded-full text-sm text-corona underline underline-offset-4 hover:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {text}
    </a>
  );
}
