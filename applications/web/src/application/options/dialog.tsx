import { useEffect, useRef } from "react";
import type { ReactElement } from "react";

import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import { TEXT_CLASS_NAME } from "@ovr/ui/button/classes";
import { DebugExport } from "@ovr/ui/debug/export";
import type { DebugLogs } from "@ovr/copilot/debug/schema";
import { KeyForgetButton } from "@ovr/ui/key/forget";
import { useKey } from "@ovr/ui/key/use";
import { MemoryButton } from "@ovr/ui/memory/button";
import type { MemoryPorts } from "@ovr/copilot/memory/schema";
import { LanguageControl } from "@ovr/ui/preference/languages";
import type { LanguageChoice } from "@ovr/copilot/preference/schema";

import { FeedbackLink } from "@/application/feedback/link";
import { OptionsNotice } from "@/application/options/notice";
import { selectOptionsMessages } from "@/application/options/messages";
import { RoomCredit } from "@/room/credit";

export type OptionsDialogProps = {
  store: KeyStore;
  memory: MemoryPorts;
  logs: DebugLogs;
  language: string;
  provider: Provider;
  onLanguageChange: (language: LanguageChoice) => void;
  onClose: () => void;
};

const DIVIDER_CLASS_NAME =
  "relative after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gris/25 last:after:hidden";

export function OptionsDialog(props: OptionsDialogProps): ReactElement {
  const { store, memory, logs, language, provider, onLanguageChange, onClose } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const messages = selectOptionsMessages(language);
  const apiKey = useKey(store, provider);

  useEffect(function showAsModal() {
    const dialog = dialogRef.current;

    if (dialog !== null && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  function closeDialog(): void {
    dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="options-title"
      onClose={onClose}
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[calc(100dvh-2rem)] w-full max-w-none overflow-y-auto rounded-t-2xl border border-gris/50 bg-umbra px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-left text-corona backdrop:bg-umbra/70 sm:inset-0 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-md sm:rounded-2xl"
    >
      <div className="mb-2 flex min-h-12 items-center justify-between gap-4">
        <h2 id="options-title" className="text-base font-medium">
          {messages.title}
        </h2>
        <button
          type="button"
          onClick={closeDialog}
          className={`${TEXT_CLASS_NAME} -mr-3 min-h-11 px-3`}
        >
          {messages.close}
        </button>
      </div>
      <div className="flex flex-col">
        <div className={`flex min-h-16 items-center justify-between gap-3 ${DIVIDER_CLASS_NAME}`}>
          <span aria-hidden="true" className="text-sm text-gris">
            {messages.language}
          </span>
          <div className="w-48">
            <LanguageControl language={language} onLanguageChange={onLanguageChange} />
          </div>
        </div>
        <div className={DIVIDER_CLASS_NAME}>
          <OptionsNotice language={language} />
        </div>
        <div className={DIVIDER_CLASS_NAME}>
          <MemoryButton ports={memory} language={language} />
        </div>
        <div className={DIVIDER_CLASS_NAME}>
          <FeedbackLink provider={provider} language={language} />
        </div>
        {apiKey !== null && (
          <div className={DIVIDER_CLASS_NAME}>
            <KeyForgetButton
              store={store}
              language={language}
              provider={provider}
              onForgotten={onClose}
            />
          </div>
        )}
        {logs.isEnabled && (
          <div className="pt-4">
            <DebugExport logs={logs} language={language} />
          </div>
        )}
        <div className="flex justify-center pt-4">
          <RoomCredit />
        </div>
      </div>
    </dialog>
  );
}
