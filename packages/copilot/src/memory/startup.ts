import { STARTUP_WAIT_IN_MILLISECONDS } from "@ovr/copilot/memory/limits";
import type { MemoryStore } from "@ovr/copilot/memory/schema";

export function restoreWithin(
  memoryStore: Pick<MemoryStore, "restore">,
  waitInMilliseconds: number = STARTUP_WAIT_IN_MILLISECONDS,
): Promise<void> {
  const wait = Promise.withResolvers<void>();
  const timeoutId = globalThis.setTimeout(wait.resolve, waitInMilliseconds);
  const restoring = memoryStore.restore().finally(() => globalThis.clearTimeout(timeoutId));

  return Promise.race([restoring, wait.promise]);
}
