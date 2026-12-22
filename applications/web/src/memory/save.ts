import type { MemoryContext, SaveOutcome } from "@/memory/schema";
import { buildRecord } from "@/memory/snapshot";

export async function saveMemory(context: MemoryContext): Promise<SaveOutcome> {
  let outcome: SaveOutcome = "session";
  const isDone = await context.enqueue(async () => {
    outcome = await writeSnapshot(context);
  });

  if (!isDone) {
    context.state.publish({ hasStorageFailed: true });

    return "failed";
  }

  return outcome;
}

async function writeSnapshot(context: MemoryContext): Promise<SaveOutcome> {
  const { state, taskStore, database } = context;
  const snapshot = state.read();

  if (!snapshot.isPersistent) {
    return snapshot.hasRestoreFailed ? "unavailable" : "session";
  }

  const { record, isTaskLost } = buildRecord(snapshot, taskStore.getMachine(), context.parkedTask);
  const isWritten = await database.update(record);

  if (!isWritten) {
    state.publish({ isPersistent: false });

    return "session";
  }

  state.publish({ hasStorageFailed: isTaskLost });

  return "stored";
}
