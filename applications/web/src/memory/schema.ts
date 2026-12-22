import type {
  MemoryFact,
  MemoryProfile,
  MemoryRecord,
  RememberArguments,
} from "@ovr/contracts/memory/schema";
import type { KeyStore } from "@ovr/contracts/key/schema";

import type { TaskStore } from "@/guide/schema";
import type { PreferenceStore } from "@/preference/schema";

export type ConnectionRequest = {
  factory: IDBFactory;
  shouldCreate: boolean;
};

export type MemoryDatabase = {
  load: () => Promise<MemoryRecord | null>;
  create: (record: MemoryRecord) => Promise<void>;
  update: (record: MemoryRecord) => Promise<void>;
  remove: () => Promise<void>;
};

export type MemorySnapshot = {
  profile: MemoryProfile;
  facts: readonly MemoryFact[];
  isPersistent: boolean;
  hasStorageFailed: boolean;
};

export type MemoryStore = {
  getSnapshot: () => MemorySnapshot;
  subscribe: (listener: () => void) => () => void;
  restore: () => Promise<void>;
  remember: (remembered: RememberArguments) => Promise<boolean>;
  deleteFact: (fact: MemoryFact) => Promise<void>;
  setPersistent: (isPersistent: boolean) => Promise<void>;
  erase: () => Promise<void>;
};

export type MemoryStoreRequest = {
  database: MemoryDatabase;
  taskStore: TaskStore;
};

export type EraseEverythingRequest = {
  memoryStore: MemoryStore;
  keyStore: KeyStore;
  preferenceStore: PreferenceStore;
  clearDrawings: () => void;
  clearLogs: () => void;
};

export type MemoryLanguageMessages = {
  title: string;
  remember: string;
  kept: string;
  failed: string;
  profile: string;
  facts: string;
  task: string;
  nothing: string;
  level: string;
  hand: string;
  units: string;
  values: Record<MemoryProfileChoice, string>;
  step: (step: number, count: number) => string;
  remove: string;
  erase: string;
  confirm: string;
  erased: string;
  close: string;
};

export type MemoryProfileChoice = NonNullable<MemoryProfile[keyof MemoryProfile]>;

export type MemoryPorts = {
  memoryStore: MemoryStore;
  taskStore: TaskStore;
  eraseEverything: () => Promise<void>;
};
