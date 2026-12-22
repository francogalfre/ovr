import type { ReactElement } from "react";

import type { MemoryLanguageMessages, MemorySnapshot } from "@/memory/schema";

export type MemoryAlertProps = {
  snapshot: MemorySnapshot;
  messages: MemoryLanguageMessages;
};

export function MemoryAlert({ snapshot, messages }: MemoryAlertProps): ReactElement | null {
  if (!snapshot.hasStorageFailed && !snapshot.hasEraseFailed) {
    return null;
  }

  return (
    <p role="alert" className="text-sm text-wrong">
      {snapshot.hasEraseFailed ? messages.eraseFailed : messages.failed}
    </p>
  );
}
