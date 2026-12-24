import { useRef, useState } from "react";
import type { ReactElement } from "react";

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
        className="pointer-events-auto flex min-h-12 w-full items-center rounded-none text-left text-sm text-corona hover:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      >
        {selectMemoryMessages(language).title}
      </button>
      {isOpen ? <MemoryDialog ports={ports} language={language} onClose={close} /> : null}
    </>
  );
}
