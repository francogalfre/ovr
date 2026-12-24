import type { ReactElement } from "react";

import { selectKeyMessages } from "@ovr/ui/key/messages";

import { selectOptionsMessages } from "@/application/options/messages";

export type OptionsNoticeProps = {
  language: string;
};

export function OptionsNotice({ language }: OptionsNoticeProps): ReactElement {
  const messages = selectKeyMessages(language);
  const optionsMessages = selectOptionsMessages(language);

  return (
    <details className="group text-[13px] leading-[18px] text-gris">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-sm text-corona hover:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona [&::-webkit-details-marker]:hidden">
        <span>{optionsMessages.notice}</span>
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
      <div className="flex flex-col gap-3 pb-3">
        <section className="flex flex-col gap-1">
          <h3 className="font-medium text-corona">Gemini</h3>
          <p>{messages.geminiPrivacyNote}</p>
          <p>{messages.geminiCostNote}</p>
        </section>
        <section className="flex flex-col gap-1">
          <h3 className="font-medium text-corona">OpenAI</h3>
          <p>{messages.openaiPrivacyNote}</p>
        </section>
        <p>{messages.spendingNote}</p>
      </div>
    </details>
  );
}
