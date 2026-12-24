import { useEffect, useRef } from "react";
import type { ReactElement } from "react";

import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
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

const ROW_CLASS_NAME =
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
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[calc(100dvh-2rem)] w-full max-w-none overflow-y-auto rounded-t-2xl border border-gris/50 bg-umbra p-4 text-left text-corona backdrop:bg-umbra/70 sm:inset-0 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-md sm:rounded-2xl"
    >
      <div className="flex min-h-12 items-center justify-between gap-4">
        <h2 id="options-title" className="text-xl font-medium">
          {messages.title}
        </h2>
        <button
          type="button"
          onClick={closeDialog}
          className="min-h-11 rounded-full px-2 text-sm text-gris underline underline-offset-4 hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
        >
          {messages.close}
        </button>
      </div>
      <div className="flex flex-col">
        <div className={`flex min-h-12 items-center justify-between gap-3 ${ROW_CLASS_NAME}`}>
          <span aria-hidden="true" className="text-sm text-gris">
            {messages.language}
          </span>
          <div className="w-48">
            <LanguageControl language={language} onLanguageChange={onLanguageChange} />
          </div>
        </div>
        <div className={ROW_CLASS_NAME}>
          <OptionsNotice language={language} />
        </div>
        <div className={ROW_CLASS_NAME}>
          <MemoryButton ports={memory} language={language} />
        </div>
        <div className={ROW_CLASS_NAME}>
          <FeedbackLink provider={provider} language={language} />
        </div>
        {apiKey !== null && (
          <div className={ROW_CLASS_NAME}>
            <KeyForgetButton
              store={store}
              language={language}
              provider={provider}
              onForgotten={onClose}
            />
          </div>
        )}
        {logs.isEnabled && (
          <div className="pt-3">
            <DebugExport logs={logs} language={language} />
          </div>
        )}
        <div className="flex justify-center pt-3">
          <RoomCredit />
        </div>
      </div>
    </dialog>
  );
}
