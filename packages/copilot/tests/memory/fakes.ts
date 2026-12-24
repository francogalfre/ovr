import { IDBFactory } from "fake-indexeddb";

import { createTaskStore } from "@ovr/copilot/guide/store";
import {
  DATABASE_NAME,
  DATABASE_VERSION,
  OBJECT_STORE_NAME,
  RECORD_KEY,
} from "@ovr/copilot/memory/limits";
import { createMemoryDatabase } from "@ovr/copilot/memory/database";
import { createEraseMarker } from "@ovr/copilot/memory/marker";
import type { MemoryDatabase, MemoryPorts } from "@ovr/copilot/memory/schema";
import { createMemoryStore } from "@ovr/copilot/memory/store";
import { createFakeKeyStorage } from "@ovr/copilot/tests/key/fakes";

export function createFakeFactory(): IDBFactory {
  return new IDBFactory();
}

export function createMemoryHarness(
  factory: IDBFactory = createFakeFactory(),
  overrides: Partial<MemoryDatabase> = {},
  storage = createFakeKeyStorage(),
) {
  const database = { ...createMemoryDatabase(factory), ...overrides };
  const taskStore = createTaskStore();
  const marker = createEraseMarker(storage);
  const memoryStore = createMemoryStore({ database, taskStore, marker });
  const ports: MemoryPorts = {
    memoryStore,
    taskStore,
    eraseEverything: async () => true,
    deleteTask: () => memoryStore.deleteTask(),
  };

  return { factory, database, taskStore, memoryStore, ports, storage, marker };
}

export function putRaw(factory: IDBFactory, stored: string): Promise<void> {
  const written = Promise.withResolvers<void>();
  const openRequest = factory.open(DATABASE_NAME, DATABASE_VERSION);

  openRequest.onupgradeneeded = () => openRequest.result.createObjectStore(OBJECT_STORE_NAME);
  openRequest.onsuccess = () => {
    const transaction = openRequest.result.transaction(OBJECT_STORE_NAME, "readwrite");
    transaction.objectStore(OBJECT_STORE_NAME).put(stored, RECORD_KEY);
    transaction.oncomplete = () => {
      openRequest.result.close();
      written.resolve();
    };
  };

  return written.promise;
}

export function holdConnection(factory: IDBFactory): Promise<IDBDatabase> {
  const holding = Promise.withResolvers<IDBDatabase>();
  const openRequest = factory.open(DATABASE_NAME, DATABASE_VERSION);

  openRequest.onupgradeneeded = () => openRequest.result.createObjectStore(OBJECT_STORE_NAME);
  openRequest.onsuccess = () => holding.resolve(openRequest.result);

  return holding.promise;
}

export function holdWrites(database: IDBDatabase): () => void {
  const transaction = database.transaction(OBJECT_STORE_NAME, "readwrite");
  let isHeld = true;

  function keepBusy(): void {
    if (isHeld) {
      transaction.objectStore(OBJECT_STORE_NAME).get(RECORD_KEY).onsuccess = keepBusy;
    }
  }

  keepBusy();

  return () => {
    isHeld = false;
  };
}

export async function listDatabaseNames(factory: IDBFactory): Promise<(string | undefined)[]> {
  const databases = await factory.databases();

  return databases.map((database) => database.name);
}
