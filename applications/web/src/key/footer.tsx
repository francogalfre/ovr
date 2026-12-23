import type { ReactElement } from "react";

import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

import { FeedbackLink } from "@/feedback/link";
import { KeyBackButton } from "@/key/back";
import { MemoryButton } from "@/memory/button";
import { selectMemoryMessages } from "@/memory/messages";
import type { MemoryPorts } from "@/memory/schema";

export type KeyFooterProps = {
  store: KeyStore;
  memory: MemoryPorts;
  language: string;
  provider: Provider;
  onProviderChange: (provider: Provider) => void;
};

export function KeyFooter(props: KeyFooterProps): ReactElement {
  const { language, provider } = props;

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-gris/25 pt-3">
      <p className="text-sm text-gris">{selectMemoryMessages(language).summary}</p>
      <div className="grid gap-2 min-[20rem]:grid-cols-2">
        <MemoryButton ports={props.memory} language={language} />
        <FeedbackLink provider={provider} language={language} />
      </div>
      <KeyBackButton
        store={props.store}
        language={language}
        provider={provider}
        onProviderChange={props.onProviderChange}
      />
    </div>
  );
}
