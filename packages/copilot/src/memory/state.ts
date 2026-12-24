import type { MemoryState, WriteQueue } from "@ovr/copilot/memory/schema";
import { EMPTY_SNAPSHOT } from "@ovr/copilot/memory/snapshot";

export function createMemoryState(): MemoryState {
  const listeners = new Set<() => void>();
  let snapshot = EMPTY_SNAPSHOT;

  return {
    read: () => snapshot,
    publish: (change) => {
      snapshot = { ...snapshot, ...change };

      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function createWriteQueue(): WriteQueue {
  let pending: Promise<boolean> = Promise.resolve(true);

  return (write) => {
    pending = pending.then(write).then(
      () => true,
      () => false,
    );

    return pending;
  };
}
