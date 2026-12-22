import { IDBFactory } from "fake-indexeddb";

import { createTaskStore } from "@/guide/store";
import { createMemoryDatabase } from "@/memory/database";
import type { MemoryPorts } from "@/memory/schema";
import { createMemoryStore } from "@/memory/store";

export function createFakeFactory(): IDBFactory {
  return new IDBFactory();
}

export function createMemoryHarness(factory: IDBFactory = createFakeFactory()) {
  const database = createMemoryDatabase(factory);
  const taskStore = createTaskStore();
  const memoryStore = createMemoryStore({ database, taskStore });
  const ports: MemoryPorts = { memoryStore, taskStore, eraseEverything: async () => {} };

  return { factory, database, taskStore, memoryStore, ports };
}

export async function listDatabaseNames(factory: IDBFactory): Promise<(string | undefined)[]> {
  const databases = await factory.databases();

  return databases.map((database) => database.name);
}
