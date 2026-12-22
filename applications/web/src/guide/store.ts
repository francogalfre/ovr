import type { TaskMachine } from "@ovr/shared/guide/schema";

import { clearTaskWhenOwnerChanges } from "@/guide/owner";
import type { TaskStore } from "@/guide/schema";
import { keyStore } from "@/key/store";
import { preferenceStore } from "@/preference/store";

export function createTaskStore(): TaskStore {
  const listeners = new Set<() => void>();
  let current: TaskMachine | null = null;
  let entry = 0;

  return {
    getMachine: () => current,
    getEntry: () => entry,
    setMachine: (machine) => {
      current = machine;
      entry += 1;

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

export const taskStore = createTaskStore();

clearTaskWhenOwnerChanges({ taskStore, keyStore, preferenceStore });
