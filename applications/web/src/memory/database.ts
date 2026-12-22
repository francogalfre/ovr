import { z } from "zod";

import type { JsonValue } from "@ovr/contracts/live/contract";
import { migrateMemoryRecord } from "@ovr/contracts/memory/migrate";
import type { MemoryRecord } from "@ovr/contracts/memory/schema";

import { openMemoryDatabase } from "@/memory/connection";
import { DATABASE_NAME, OBJECT_STORE_NAME, RECORD_KEY } from "@/memory/limits";
import type { MemoryDatabase } from "@/memory/schema";

const SerializedRecordSchema = z.string();

export function createMemoryDatabase(factory: IDBFactory | undefined): MemoryDatabase {
  return {
    load: () => loadRecord(requireFactory(factory)),
    create: (record) => writeRecord(requireFactory(factory), record, true),
    update: (record) => writeRecord(requireFactory(factory), record, false),
    remove: () => removeDatabase(requireFactory(factory)),
  };
}

function requireFactory(factory: IDBFactory | undefined): IDBFactory {
  if (factory === undefined) {
    throw new Error("This browser has no IndexedDB");
  }

  return factory;
}

async function loadRecord(factory: IDBFactory): Promise<MemoryRecord | null> {
  const database = await openMemoryDatabase({ factory, shouldCreate: false });

  if (database === null) {
    return null;
  }

  const stored = await readStored(database).finally(() => database.close());
  const record = migrateMemoryRecord(parseStored(stored));

  if (record === null) {
    await removeDatabase(factory);
  }

  return record;
}

function readStored(database: IDBDatabase): Promise<string | null> {
  const transaction = database.transaction(OBJECT_STORE_NAME, "readonly");
  const readRequest = transaction.objectStore(OBJECT_STORE_NAME).get(RECORD_KEY);
  const reading = Promise.withResolvers<string | null>();

  readRequest.addEventListener("success", () =>
    reading.resolve(SerializedRecordSchema.safeParse(readRequest.result).data ?? null),
  );
  readRequest.addEventListener("error", () => reading.reject(readRequest.error));

  return reading.promise;
}

function parseStored(stored: string | null): JsonValue {
  try {
    return z.json().parse(JSON.parse(stored ?? "null"));
  } catch {
    return null;
  }
}

async function writeRecord(
  factory: IDBFactory,
  record: MemoryRecord,
  shouldCreate: boolean,
): Promise<void> {
  const database = await openMemoryDatabase({ factory, shouldCreate });

  if (database === null) {
    return;
  }

  await putRecord(database, record).finally(() => database.close());
}

function putRecord(database: IDBDatabase, record: MemoryRecord): Promise<void> {
  const transaction = database.transaction(OBJECT_STORE_NAME, "readwrite");
  const writing = Promise.withResolvers<void>();

  transaction.objectStore(OBJECT_STORE_NAME).put(JSON.stringify(record), RECORD_KEY);
  transaction.addEventListener("complete", () => writing.resolve());
  transaction.addEventListener("abort", () => writing.reject(transaction.error));

  return writing.promise;
}

function removeDatabase(factory: IDBFactory): Promise<void> {
  const deleteRequest = factory.deleteDatabase(DATABASE_NAME);
  const removal = Promise.withResolvers<void>();

  deleteRequest.addEventListener("success", () => removal.resolve());
  deleteRequest.addEventListener("error", () => removal.reject(deleteRequest.error));

  return removal.promise;
}
