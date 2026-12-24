import type { ReactElement } from "react";

import type { ProviderLinkMessages } from "@ovr/ui/key/messages";

export function KeyLink({ text, url }: ProviderLinkMessages): ReactElement {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="absolute inset-y-0 right-0 flex items-center rounded-full pr-4 pl-2 text-[13px] text-gris underline underline-offset-4 hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {text}
    </a>
  );
}
