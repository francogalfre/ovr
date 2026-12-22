import type { TaskMachine } from "@ovr/shared/guide/schema";

import { clearTaskWhenOwnerChanges } from "@/guide/owner";
import type { TaskStore } from "@/guide/schema";
import { keyStore } from "@/key/store";
import { preferenceStore } from "@/preference/store";

export function createTaskStore(): TaskStore {
  const listeners = new Set<() => void>();
  let current: TaskMachine | null = null;
  let changeCount = 0;
  let checkCount = 0;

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
    beginCheck: () => {
      checkCount += 1;

      const check = checkCount;
      const change = changeCount;

      return () => check === checkCount && change === changeCount;
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const taskStore = createTaskStore();

clearTaskWhenOwnerChanges({ taskStore, keyStore, preferenceStore });
