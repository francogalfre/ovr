import type { ReactElement } from "react";

import { MOTION_CLASS_NAME, ROW_CLASS_NAME } from "@ovr/ui/button/classes";
import { selectKeyMessages } from "@ovr/ui/key/messages";

import { selectOptionsMessages } from "@/application/options/messages";

export type OptionsNoticeProps = {
  language: string;
};

const SUMMARY_CLASS_NAME = `${ROW_CLASS_NAME} list-none justify-between gap-3 [&::-webkit-details-marker]:hidden`;

export function OptionsNotice({ language }: OptionsNoticeProps): ReactElement {
  const messages = selectKeyMessages(language);
  const optionsMessages = selectOptionsMessages(language);

  return (
    <details className="group text-xs leading-[18px] text-gris">
      <summary className={SUMMARY_CLASS_NAME}>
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
          className={`${MOTION_CLASS_NAME} size-4 shrink-0 text-gris group-open:rotate-180`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="flex flex-col gap-4 pt-1 pb-4">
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
