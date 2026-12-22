import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { selectKeyMessages, selectPrivacyNote, selectProviderLinkMessages } from "@/key/messages";

export type KeyNotesProps = {
  language: string;
  provider: Provider;
};

export function KeyNotes({ language, provider }: KeyNotesProps): ReactElement {
  const messages = selectKeyMessages(language);
  const link = selectProviderLinkMessages(messages, provider);

  return (
    <div className="mt-6 flex flex-col gap-2 text-sm text-gris">
      <p>{messages.spendingNote}</p>
      <p>{selectPrivacyNote(messages, provider)}</p>
      <p>
        <a
          href={link.url}
          target="_blank"
          rel="noreferrer"
          className="text-corona underline underline-offset-4 hover:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
        >
          {link.text}
        </a>
      </p>
    </div>
  );
}
