import { z } from "zod";

import type {
  MemoryFact,
  MemoryProfile,
  MemoryReading,
  MemoryRecord,
  RememberArguments,
  StoredTask,
} from "@ovr/contracts/memory/schema";
import type { KeyStore } from "@ovr/contracts/key/schema";

import type { TaskStore } from "@/guide/schema";
import type { PreferenceStore } from "@/preference/schema";

export const SerializedRecordSchema = z.string();

export type ConnectionRequest = {
  factory: IDBFactory;
  shouldCreate: boolean;
  deadlineInMilliseconds: number;
};

export type OpenAttempt = {
  openRequest: IDBOpenDBRequest;
  connection: PromiseWithResolvers<IDBDatabase | null>;
  isAbsent: boolean;
  isAbandoned: boolean;
};

export type MemoryLoad = { status: "absent" } | Exclude<MemoryReading, { status: "unreadable" }>;

export type MemoryDatabase = {
  load: () => Promise<MemoryLoad>;
  create: (record: MemoryRecord) => Promise<void>;
  update: (record: MemoryRecord) => Promise<boolean>;
  remove: () => Promise<void>;
  exists: () => Promise<boolean>;
};

export type MemorySnapshot = {
  profile: MemoryProfile;
  facts: readonly MemoryFact[];
  isPersistent: boolean;
  hasStorageFailed: boolean;
  hasEraseFailed: boolean;
  hasRestoreFailed: boolean;
  isSavedMemoryUnread: boolean;
  isDeletedElsewhere: boolean;
  isTurningOn: boolean;
  isErasing: boolean;
  parkedTask: StoredTask | null;
};

export type MemoryState = {
  read: () => MemorySnapshot;
  publish: (change: Partial<MemorySnapshot>) => void;
  subscribe: (listener: () => void) => () => void;
};

export type EraseMarker = {
  isPending: () => boolean;
  mark: () => void;
  clear: () => void;
};

export type WriteQueue = (write: () => Promise<void>) => Promise<boolean>;

export type MemoryContext = {
  database: MemoryDatabase;
  taskStore: TaskStore;
  marker: EraseMarker;
  state: MemoryState;
  enqueue: WriteQueue;
  toggleCount: number;
  isSessionStarted: boolean;
};

export type SaveOutcome = "stored" | "session" | "unavailable" | "deleted" | "failed";

export type MemoryStore = {
  getSnapshot: () => MemorySnapshot;
  subscribe: (listener: () => void) => () => void;
  restore: () => Promise<void>;
  remember: (remembered: RememberArguments) => Promise<SaveOutcome>;
  deleteFact: (fact: MemoryFact) => Promise<void>;
  deleteTask: () => void;
  setPersistent: (isPersistent: boolean) => Promise<void>;
  erase: () => Promise<boolean>;
  noteSessionStart: () => void;
  endConversation: () => void;
};

export type MemoryStoreRequest = {
  database: MemoryDatabase;
  taskStore: TaskStore;
  marker: EraseMarker;
};

export type BuiltRecord = {
  record: MemoryRecord;
  isTaskLost: boolean;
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
  summary: string;
  remember: string;
  kept: string;
  failed: string;
  eraseFailed: string;
  unread: string;
  erasing: string;
  confirmHint: string;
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
  eraseEverything: () => Promise<boolean>;
  deleteTask: () => void;
};

export type ShownTask = {
  task: { title: string; steps: readonly object[] };
  stepIndex: number;
};
