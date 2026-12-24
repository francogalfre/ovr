import { useRef, useState } from "react";
import type { ReactElement } from "react";

import { ROW_CLASS_NAME } from "@ovr/ui/button/classes";
import { MemoryDialog } from "@ovr/ui/memory/dialog";
import { selectMemoryMessages } from "@ovr/ui/memory/messages";
import type { MemoryPorts } from "@ovr/copilot/memory/schema";

export type MemoryButtonProps = {
  ports: MemoryPorts;
  language: string;
};

export function MemoryButton({ ports, language }: MemoryButtonProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  function close(): void {
    setIsOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className={ROW_CLASS_NAME}
      >
        {selectMemoryMessages(language).title}
      </button>
      {isOpen ? <MemoryDialog ports={ports} language={language} onClose={close} /> : null}
    </>
  );
}
