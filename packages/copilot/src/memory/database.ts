import { readMemoryRecord } from "@ovr/contracts/memory/migrate";
import type { MemoryRecord } from "@ovr/contracts/memory/schema";
import { openMemoryDatabase } from "@ovr/copilot/memory/connection";
import { withDeadline } from "@ovr/copilot/memory/deadline";
import {
  DATABASE_NAME,
  DEADLINE_IN_MILLISECONDS,
  REFUSED_STORAGE_ERRORS,
} from "@ovr/copilot/memory/limits";
import { parseStored, putRecord, readStored } from "@ovr/copilot/memory/record";
import type { ConnectionRequest, MemoryDatabase, MemoryLoad } from "@ovr/copilot/memory/schema";

export function createMemoryDatabase(
  factory: IDBFactory | undefined,
  deadlineInMilliseconds: number = DEADLINE_IN_MILLISECONDS,
): MemoryDatabase {
  function connect(shouldCreate: boolean): ConnectionRequest {
    if (factory === undefined) {
      throw new Error("This browser has no IndexedDB");
    }

    return { factory, shouldCreate, deadlineInMilliseconds };
  }

  return {
    load: async () => loadRecord(connect(false)),
    create: async (record) => {
      await writeRecord(connect(true), record);
    },
    update: async (record) => writeRecord(connect(false), record),
    remove: async () => {
      if (factory !== undefined) {
        await removeDatabase(connect(false));
      }
    },
    exists: async () => hasDatabase(connect(false)),
  };
}

async function loadRecord(request: ConnectionRequest): Promise<MemoryLoad> {
  const database = await openMemoryDatabase(request);

  if (database === null) {
    return { status: "absent" };
  }

  const stored = await withDeadline(readStored(database), request.deadlineInMilliseconds).finally(
    () => database.close(),
  );
  if (stored === null) {
    return { status: "absent" };
  }

  const reading = readMemoryRecord(parseStored(stored));

  if (reading.status === "unreadable") {
    await removeDatabase(request);

    return { status: "absent" };
  }

  return reading;
}

async function writeRecord(request: ConnectionRequest, record: MemoryRecord): Promise<boolean> {
  const database = await openMemoryDatabase(request);

  if (database === null) {
    return false;
  }

  await putRecord(database, record, request.deadlineInMilliseconds).finally(() => database.close());

  return true;
}

async function removeDatabase(request: ConnectionRequest): Promise<void> {
  try {
    await deleteDatabase(request);
  } catch (error) {
    if (!(error instanceof Error && REFUSED_STORAGE_ERRORS.includes(error.name))) {
      throw error;
    }
  }
}

async function deleteDatabase(request: ConnectionRequest): Promise<void> {
  const deleteRequest = request.factory.deleteDatabase(DATABASE_NAME);
  const removal = Promise.withResolvers<void>();

  deleteRequest.addEventListener("success", () => removal.resolve());
  deleteRequest.addEventListener("error", () => removal.reject(deleteRequest.error));

  await withDeadline(removal.promise, request.deadlineInMilliseconds);
}

async function hasDatabase(request: ConnectionRequest): Promise<boolean> {
  const databases = await withDeadline(request.factory.databases(), request.deadlineInMilliseconds);

  return databases.some((database) => database.name === DATABASE_NAME);
}
