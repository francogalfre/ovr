import { resume } from "@ovr/shared/guide/machine";

import type { MemorySnapshot, MemoryStore, MemoryStoreRequest } from "@/memory/schema";
import { addRemembered, buildRecord, EMPTY_SNAPSHOT } from "@/memory/snapshot";

export function createMemoryStore({ database, taskStore }: MemoryStoreRequest): MemoryStore {
  const listeners = new Set<() => void>();
  let snapshot = EMPTY_SNAPSHOT;
  let pending: Promise<void> = Promise.resolve();

  function publish(change: Partial<MemorySnapshot>): void {
    snapshot = { ...snapshot, ...change };

    for (const listener of listeners) {
      listener();
    }
  }

  function enqueue(write: () => Promise<void>): Promise<void> {
    pending = pending.then(write).then(
      () => publish({ hasStorageFailed: false }),
      () => publish({ hasStorageFailed: true }),
    );

    return pending;
  }

  function save(): Promise<void> {
    return enqueue(async () => {
      if (snapshot.isPersistent) {
        await database.update(buildRecord(snapshot, taskStore.getMachine()));
      }
    });
  }

  async function restore(): Promise<void> {
    await enqueue(async () => {
      const record = await database.load();

      if (record === null) {
        return;
      }

      publish({ profile: record.profile, facts: record.facts, isPersistent: true });

      if (record.task !== null && taskStore.getChangeCount() === 0) {
        taskStore.setMachine(resume(record.task.task, record.task.stepIndex));
      }
    });
  }

  async function setPersistent(isPersistent: boolean): Promise<void> {
    publish({ isPersistent });

    await enqueue(() =>
      isPersistent
        ? database.create(buildRecord(snapshot, taskStore.getMachine()))
        : database.remove(),
    );

    if (isPersistent && snapshot.hasStorageFailed) {
      publish({ isPersistent: false });
    }
  }

  async function erase(): Promise<void> {
    publish(EMPTY_SNAPSHOT);
    taskStore.setMachine(null);

    await enqueue(database.remove);
  }

  taskStore.subscribe(() => void save());

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    restore,
    remember: async (remembered) => {
      publish(addRemembered(snapshot, remembered));
      await save();

      return snapshot.isPersistent && !snapshot.hasStorageFailed;
    },
    deleteFact: (fact) => {
      publish({ facts: snapshot.facts.filter((known) => known !== fact) });

      return save();
    },
    setPersistent,
    erase,
  };
}
