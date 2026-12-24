import { useState } from "react";
import type { ReactElement } from "react";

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
    <div className="flex flex-col items-start gap-2 border-t border-gris/25 pt-4">
      <button
        type="button"
        onClick={press}
        aria-disabled={isBusy}
        onBlur={() => setIsConfirming(false)}
        className="rounded-full border border-gris/50 px-4 py-2 text-sm text-corona hover:bg-corona/15 aria-disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      >
        {isBusy ? messages.erasing : idleLabel}
      </button>
      <p role="status" className="text-sm text-gris">
        {isBusy ? messages.erasing : idleHint}
      </p>
    </div>
  );
}
