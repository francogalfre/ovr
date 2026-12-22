import type { KeyStore } from "@ovr/contracts/key/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";

import type { PreferenceStore } from "@/preference/schema";

export type TaskStore = {
  getMachine: () => TaskMachine | null;
  getChangeCount: () => number;
  setMachine: (machine: TaskMachine | null) => void;
  recordFailure: (errorId: string) => void;
  beginCheck: () => () => boolean;
  beginRead: () => () => boolean;
  subscribe: (listener: () => void) => () => void;
};

export type TaskOwnerStores = {
  taskStore: TaskStore;
  keyStore: KeyStore;
  preferenceStore: PreferenceStore;
};
