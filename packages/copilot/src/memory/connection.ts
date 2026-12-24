import { withDeadline } from "@ovr/copilot/memory/deadline";
import {
  BLOCKED_MESSAGE,
  DATABASE_NAME,
  DATABASE_VERSION,
  OBJECT_STORE_NAME,
} from "@ovr/copilot/memory/limits";
import type { ConnectionRequest, OpenAttempt } from "@ovr/copilot/memory/schema";

export function openMemoryDatabase(request: ConnectionRequest): Promise<IDBDatabase | null> {
  const attempt: OpenAttempt = {
    openRequest: request.factory.open(DATABASE_NAME, DATABASE_VERSION),
    connection: Promise.withResolvers<IDBDatabase | null>(),
    isAbsent: false,
    isAbandoned: false,
  };

  watchUpgrade(attempt, request.shouldCreate);
  watchOutcome(attempt);

  return withDeadline(attempt.connection.promise, request.deadlineInMilliseconds).catch(
    (error: Error) => {
      attempt.isAbandoned = true;
      throw error;
    },
  );
}

function watchUpgrade(attempt: OpenAttempt, shouldCreate: boolean): void {
  const { openRequest } = attempt;

  openRequest.addEventListener("upgradeneeded", () => {
    if (shouldCreate && !attempt.isAbandoned) {
      openRequest.result.createObjectStore(OBJECT_STORE_NAME);
      return;
    }

    attempt.isAbsent = true;
    openRequest.transaction?.abort();
  });
}

function watchOutcome(attempt: OpenAttempt): void {
  const { openRequest, connection } = attempt;

  openRequest.addEventListener("success", () => acceptConnection(attempt));
  openRequest.addEventListener("blocked", () => connection.reject(new Error(BLOCKED_MESSAGE)));
  openRequest.addEventListener("error", (event) => {
    event.preventDefault();

    if (attempt.isAbsent) {
      connection.resolve(null);
      return;
    }

    connection.reject(openRequest.error);
  });
}

function acceptConnection({ openRequest, connection, isAbandoned }: OpenAttempt): void {
  const database = openRequest.result;

  database.addEventListener("versionchange", () => database.close());

  if (isAbandoned) {
    database.close();
    return;
  }

  connection.resolve(database);
}
