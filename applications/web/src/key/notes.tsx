import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { selectKeyMessages, selectPrivacyNote, selectTermsSummary } from "@/key/messages";

export type KeyNotesProps = {
  language: string;
  provider: Provider;
};

export function KeyNotes({ language, provider }: KeyNotesProps): ReactElement {
  const messages = selectKeyMessages(language);

  return (
    <details className="group mt-2 text-sm text-gris">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona [&::-webkit-details-marker]:hidden">
        <span>{selectTermsSummary(messages, provider)}</span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
          className="size-4 shrink-0 group-open:rotate-180"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="mb-2 flex flex-col gap-2 rounded-2xl border border-gris/50 p-4">
        <p>{selectPrivacyNote(messages, provider)}</p>
        {provider === "gemini" && <p>{messages.geminiCostNote}</p>}
        <p>{messages.spendingNote}</p>
      </div>
    </details>
  );
}
