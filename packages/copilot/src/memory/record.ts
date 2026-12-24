import { z } from "zod";

import type { JsonValue } from "@ovr/contracts/live/contract";
import { isNewerMemoryRecord } from "@ovr/contracts/memory/migrate";
import type { MemoryRecord } from "@ovr/contracts/memory/schema";
import { OBJECT_STORE_NAME, RECORD_KEY } from "@ovr/copilot/memory/limits";
import { SerializedRecordSchema } from "@ovr/copilot/memory/schema";

export function parseStored(stored: string | null): JsonValue {
  try {
    return z.json().parse(JSON.parse(stored ?? "null"));
  } catch {
    return null;
  }
}

export function readStored(database: IDBDatabase): Promise<string | null> {
  const transaction = database.transaction(OBJECT_STORE_NAME, "readonly");
  const readRequest = transaction.objectStore(OBJECT_STORE_NAME).get(RECORD_KEY);
  const reading = Promise.withResolvers<string | null>();

  readRequest.addEventListener("success", () =>
    reading.resolve(SerializedRecordSchema.safeParse(readRequest.result).data ?? null),
  );
  transaction.addEventListener("abort", () => reading.reject(transaction.error));

  return reading.promise;
}

export function putRecord(
  database: IDBDatabase,
  record: MemoryRecord,
  deadlineInMilliseconds: number,
): Promise<void> {
  const transaction = database.transaction(OBJECT_STORE_NAME, "readwrite");
  const store = transaction.objectStore(OBJECT_STORE_NAME);
  const readRequest = store.get(RECORD_KEY);
  const writing = Promise.withResolvers<void>();
  const timeoutId = globalThis.setTimeout(() => {
    transaction.abort();
    writing.reject(new Error("The database did not write in time"));
  }, deadlineInMilliseconds);

  readRequest.addEventListener("success", () => {
    const stored = SerializedRecordSchema.safeParse(readRequest.result).data ?? null;

    if (isNewerMemoryRecord(parseStored(stored))) {
      transaction.abort();
      return;
    }

    store.put(JSON.stringify(record), RECORD_KEY);
  });
  transaction.addEventListener("complete", () => writing.resolve());
  transaction.addEventListener("abort", () =>
    writing.reject(new Error("The record was not written")),
  );

  return writing.promise.finally(() => globalThis.clearTimeout(timeoutId));
}
