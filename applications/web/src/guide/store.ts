import type { TaskMachine } from "@ovr/shared/guide/schema";

import type { TaskStore } from "@/guide/schema";

export function createTaskStore(): TaskStore {
  const listeners = new Set<() => void>();
  let current: TaskMachine | null = null;

  return {
    getMachine: () => current,
    setMachine: (machine) => {
      current = machine;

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
