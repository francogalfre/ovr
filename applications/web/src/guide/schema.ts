import type { TaskMachine } from "@ovr/shared/guide/schema";

export type TaskStore = {
  getMachine: () => TaskMachine | null;
  setMachine: (machine: TaskMachine | null) => void;
  subscribe: (listener: () => void) => () => void;
};
