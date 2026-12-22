import { useEffect, useRef } from "react";
import type { ReactElement } from "react";

import { selectMemoryMessages } from "@/memory/messages";
import { MemoryPanel } from "@/memory/panel";
import type { MemoryPorts } from "@/memory/schema";

export type MemoryDialogProps = {
  ports: MemoryPorts;
  language: string;
  onClose: () => void;
};

export function MemoryDialog({ ports, language, onClose }: MemoryDialogProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const messages = selectMemoryMessages(language);

  useEffect(function showAsModal() {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="memory-title"
      onCancel={onClose}
      className="pointer-events-auto m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-gris/50 bg-umbra p-5 text-left text-corona backdrop:bg-umbra/70"
    >
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 id="memory-title" className="text-lg font-medium">
          {messages.title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-gris/50 px-4 py-2 text-sm text-gris hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
        >
          {messages.close}
        </button>
      </div>
      <MemoryPanel ports={ports} language={language} onClose={onClose} />
    </dialog>
  );
}
