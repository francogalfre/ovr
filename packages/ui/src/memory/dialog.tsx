import { useEffect, useRef } from "react";
import type { ReactElement } from "react";

import { OUTLINE_CLASS_NAME } from "@ovr/ui/button/classes";
import { selectMemoryMessages } from "@ovr/ui/memory/messages";
import { MemoryPanel } from "@ovr/ui/memory/panel";
import type { MemoryPorts } from "@ovr/copilot/memory/schema";

export type MemoryDialogProps = {
  ports: MemoryPorts;
  language: string;
  onClose: () => void;
};

export function MemoryDialog({ ports, language, onClose }: MemoryDialogProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const messages = selectMemoryMessages(language);

  function closeDialog(): void {
    dialogRef.current?.close();
  }

  useEffect(function showAsModal() {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="memory-title"
      onClose={onClose}
      className="pointer-events-auto m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-gris/50 bg-umbra p-6 text-left text-corona backdrop:bg-umbra/70"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="memory-title" className="text-base font-medium">
          {messages.title}
        </h2>
        <button
          type="button"
          onClick={closeDialog}
          className={`${OUTLINE_CLASS_NAME} text-gris hover:text-corona`}
        >
          {messages.close}
        </button>
      </div>
      <MemoryPanel ports={ports} language={language} onErased={closeDialog} />
    </dialog>
  );
}
