import { STARTUP_WAIT_IN_MILLISECONDS } from "@/memory/limits";
import type { MemoryStore } from "@/memory/schema";

export function restoreWithin(
  memoryStore: Pick<MemoryStore, "restore">,
  waitInMilliseconds: number = STARTUP_WAIT_IN_MILLISECONDS,
): Promise<void> {
  const wait = Promise.withResolvers<void>();
  const timeoutId = globalThis.setTimeout(wait.resolve, waitInMilliseconds);
  const restoring = memoryStore.restore().finally(() => globalThis.clearTimeout(timeoutId));

  return Promise.race([restoring, wait.promise]);
}
