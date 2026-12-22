import { useState } from "react";
import type { ReactElement } from "react";

import type { MemoryLanguageMessages } from "@/memory/schema";

export type MemoryEraserProps = {
  messages: MemoryLanguageMessages;
  onErase: () => void;
};

export function MemoryEraser({ messages, onErase }: MemoryEraserProps): ReactElement {
  const [isConfirming, setIsConfirming] = useState(false);

  function press(): void {
    setIsConfirming(!isConfirming);

    if (isConfirming) {
      onErase();
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={press}
        onBlur={() => setIsConfirming(false)}
        className="rounded-full border border-gris/50 px-4 py-2 text-sm text-corona hover:bg-corona/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      >
        {isConfirming ? messages.confirm : messages.erase}
      </button>
      <p role="status" className="text-sm text-gris">
        {isConfirming ? messages.confirmHint : messages.erased}
      </p>
    </div>
  );
}
