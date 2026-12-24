import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";
import type { LanguageChoice, PreferenceStore } from "@ovr/copilot/preference/schema";

export type TaskStore = {
  getMachine: () => TaskMachine | null;
  getChangeCount: () => number;
  setMachine: (machine: TaskMachine | null) => void;
  recordFailure: (errorId: string) => void;
  beginCheck: () => () => boolean;
  beginRead: () => () => boolean;
  subscribe: (listener: () => void) => () => void;
};

export type TaskOwner = {
  provider: Provider;
  language: LanguageChoice;
  apiKey: string | null;
};

export type TaskOwnerStores = {
  taskStore: TaskStore;
  keyStore: KeyStore;
  preferenceStore: PreferenceStore;
};

export type TaskOwnership = {
  noteSessionStart: () => void;
};
