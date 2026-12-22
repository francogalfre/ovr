import {
  DATABASE_NAME,
  DATABASE_VERSION,
  OBJECT_STORE_NAME,
  OPEN_TIMEOUT_IN_MILLISECONDS,
} from "@/memory/limits";
import type { ConnectionRequest } from "@/memory/schema";

export function openMemoryDatabase(request: ConnectionRequest): Promise<IDBDatabase | null> {
  const { factory, shouldCreate } = request;
  const connection = Promise.withResolvers<IDBDatabase | null>();
  const openRequest = factory.open(DATABASE_NAME, DATABASE_VERSION);
  let isAbsent = false;
  const timeoutId = globalThis.setTimeout(
    () => connection.reject(new Error("The database did not open in time")),
    OPEN_TIMEOUT_IN_MILLISECONDS,
  );

  openRequest.addEventListener("upgradeneeded", () => {
    if (shouldCreate) {
      openRequest.result.createObjectStore(OBJECT_STORE_NAME);
      return;
    }

    isAbsent = true;
    openRequest.transaction?.abort();
  });
  openRequest.addEventListener("success", () => {
    globalThis.clearTimeout(timeoutId);
    connection.resolve(openRequest.result);
  });
  openRequest.addEventListener("error", (event) => {
    event.preventDefault();
    globalThis.clearTimeout(timeoutId);

    if (isAbsent) {
      connection.resolve(null);
      return;
    }

    connection.reject(openRequest.error);
  });

  return connection.promise;
}
