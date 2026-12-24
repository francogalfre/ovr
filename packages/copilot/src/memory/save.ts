import type { MemoryContext, MemorySnapshot, SaveOutcome } from "@ovr/copilot/memory/schema";
import { buildRecord } from "@ovr/copilot/memory/snapshot";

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
    return describeOff(snapshot);
  }

  const { record, isTaskLost } = buildRecord(snapshot, taskStore.getMachine());
  const isWritten = await database.update(record);

  if (!isWritten) {
    state.publish({ isPersistent: false, isDeletedElsewhere: true });

    return "deleted";
  }

  state.publish({ hasStorageFailed: isTaskLost });

  return "stored";
}

function describeOff({ isDeletedElsewhere, hasRestoreFailed }: MemorySnapshot): SaveOutcome {
  if (isDeletedElsewhere) {
    return "deleted";
  }

  return hasRestoreFailed ? "unavailable" : "session";
}
