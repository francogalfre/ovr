import { useState } from "react";
import type { ReactElement } from "react";

import { OUTLINE_CLASS_NAME } from "@ovr/ui/button/classes";
import type { MemoryLanguageMessages } from "@ovr/ui/memory/schema";

export type MemoryEraserProps = {
  messages: MemoryLanguageMessages;
  isBusy: boolean;
  onErase: () => void;
};

export function MemoryEraser({ messages, isBusy, onErase }: MemoryEraserProps): ReactElement {
  const [isConfirming, setIsConfirming] = useState(false);

  const idleHint = isConfirming ? messages.confirmHint : messages.erased;
  const idleLabel = isConfirming ? messages.confirm : messages.erase;

  function press(): void {
    if (isBusy) {
      return;
    }

    setIsConfirming(!isConfirming);

    if (isConfirming) {
      onErase();
    }
  }

  return (
    <div className="flex flex-col items-start gap-3 border-t border-gris/25 pt-6">
      <button
        type="button"
        onClick={press}
        aria-disabled={isBusy}
        onBlur={() => setIsConfirming(false)}
        className={`${OUTLINE_CLASS_NAME} text-corona`}
      >
        {isBusy ? messages.erasing : idleLabel}
      </button>
      <p role="status" className="text-xs leading-[18px] text-gris">
        {isBusy ? messages.erasing : idleHint}
      </p>
    </div>
  );
}
