import type { TaskMachine } from "@ovr/shared/guide/schema";
import { clearTaskWhenOwnerChanges } from "@ovr/copilot/guide/owner";
import type { TaskStore } from "@ovr/copilot/guide/schema";
import { keyStore } from "@ovr/copilot/key/store";
import { preferenceStore } from "@ovr/copilot/preference/store";

function createAttemptCounter(readChangeCount: () => number): () => () => boolean {
  let attemptCount = 0;

  return () => {
    attemptCount += 1;

    const attempt = attemptCount;
    const change = readChangeCount();

    return () => attempt === attemptCount && change === readChangeCount();
  };
}

export function createTaskStore(): TaskStore {
  const listeners = new Set<() => void>();
  let current: TaskMachine | null = null;
  let changeCount = 0;
  const beginCheckAttempt = createAttemptCounter(() => changeCount);
  const beginReadAttempt = createAttemptCounter(() => changeCount);

  function notify(): void {
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    getMachine: () => current,
    getChangeCount: () => changeCount,
    setMachine: (machine) => {
      current = machine;
      changeCount += 1;
      notify();
    },
    recordFailure: (errorId) => {
      current = current?.fail(errorId) ?? null;
      notify();
    },
    beginCheck: beginCheckAttempt,
    beginRead: beginReadAttempt,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const taskStore = createTaskStore();

export const taskOwnership = clearTaskWhenOwnerChanges({
  taskStore,
  keyStore,
  preferenceStore,
});
