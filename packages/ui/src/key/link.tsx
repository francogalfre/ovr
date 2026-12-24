import type { ReactElement } from "react";

import { ExternalArrow } from "@ovr/ui/button/arrow";
import { TEXT_CLASS_NAME } from "@ovr/ui/button/classes";
import type { ProviderLinkMessages } from "@ovr/ui/key/messages";

const LINK_CLASS_NAME = `${TEXT_CLASS_NAME} mx-auto flex min-h-11 w-fit items-center gap-1 px-3 pointer-fine:mt-1 pointer-fine:min-h-8`;

export function KeyLink({ text, url }: ProviderLinkMessages): ReactElement {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={LINK_CLASS_NAME}>
      {text}
      <ExternalArrow />
    </a>
  );
}
