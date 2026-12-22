import type { ReactElement } from "react";

import type { MemoryLanguageMessages, MemorySnapshot } from "@/memory/schema";

export type MemoryAlertProps = {
  snapshot: MemorySnapshot;
  messages: MemoryLanguageMessages;
};

export function MemoryAlert({ snapshot, messages }: MemoryAlertProps): ReactElement | null {
  const failure = selectFailure(snapshot, messages);

  return failure === null ? null : (
    <p role="alert" className="text-sm text-wrong">
      {failure}
    </p>
  );
}

function selectFailure(
  { hasEraseFailed, hasStorageFailed, isSavedMemoryUnread }: MemorySnapshot,
  messages: MemoryLanguageMessages,
): string | null {
  if (hasEraseFailed) {
    return messages.eraseFailed;
  }

  if (hasStorageFailed) {
    return messages.failed;
  }

  return isSavedMemoryUnread ? messages.unread : null;
}
