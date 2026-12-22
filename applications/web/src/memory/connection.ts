import { withDeadline } from "@/memory/deadline";
import { DATABASE_NAME, DATABASE_VERSION, OBJECT_STORE_NAME } from "@/memory/limits";
import type { ConnectionRequest } from "@/memory/schema";

export function openMemoryDatabase(request: ConnectionRequest): Promise<IDBDatabase | null> {
  const { factory, shouldCreate, deadlineInMilliseconds } = request;
  const connection = Promise.withResolvers<IDBDatabase | null>();
  const openRequest = factory.open(DATABASE_NAME, DATABASE_VERSION);
  let isAbsent = false;
  let isAbandoned = false;

  openRequest.addEventListener("upgradeneeded", () => {
    if (shouldCreate && !isAbandoned) {
      openRequest.result.createObjectStore(OBJECT_STORE_NAME);
      return;
    }

    isAbsent = true;
    openRequest.transaction?.abort();
  });
  openRequest.addEventListener("success", () => {
    const database = openRequest.result;

    database.addEventListener("versionchange", () => database.close());

    if (isAbandoned) {
      database.close();
      return;
    }

    connection.resolve(database);
  });
  openRequest.addEventListener("blocked", () =>
    connection.reject(new Error("The database is blocked by another tab")),
  );
  openRequest.addEventListener("error", (event) => {
    event.preventDefault();

    if (isAbsent) {
      connection.resolve(null);
      return;
    }

    connection.reject(openRequest.error);
  });

  return withDeadline(connection.promise, deadlineInMilliseconds).catch((error: Error) => {
    isAbandoned = true;
    throw error;
  });
}
