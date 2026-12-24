import { applyStoredMemory } from "@ovr/copilot/memory/restore";
import { saveMemory } from "@ovr/copilot/memory/save";
import type { MemoryContext } from "@ovr/copilot/memory/schema";
import { buildRecord } from "@ovr/copilot/memory/snapshot";

export async function restoreMemory(context: MemoryContext): Promise<void> {
  let wasFound = false;
  const isDone = await context.enqueue(async () => {
    if (context.marker.isPending()) {
      await removeStored(context);
      return;
    }

    wasFound = await applyStoredMemory(context);
  });

  if (!isDone) {
    await reportRestoreFailure(context);
  }

  if (wasFound) {
    await saveMemory(context);
  }
}

async function reportRestoreFailure(context: MemoryContext): Promise<void> {
  const { state, marker, database } = context;
  state.publish({ hasRestoreFailed: true, hasEraseFailed: marker.isPending() });

  if (marker.isPending()) {
    return;
  }

  const wasTurnedOn = await database.exists().catch(() => false);

  state.publish({ isSavedMemoryUnread: wasTurnedOn && !state.read().isPersistent });
}

export async function turnMemoryOn(context: MemoryContext): Promise<void> {
  context.toggleCount += 1;

  const toggle = context.toggleCount;
  context.state.publish({ isTurningOn: true, hasStorageFailed: false });

  const isDone = await context.enqueue(async () => {
    if (toggle === context.toggleCount) {
      await createStored(context, toggle);
    }
  });

  if (!isDone && toggle === context.toggleCount) {
    context.state.publish({ isTurningOn: false, isPersistent: false, hasStorageFailed: true });
  }
}

async function createStored(context: MemoryContext, toggle: number): Promise<void> {
  if (context.marker.isPending()) {
    await removeStored(context);
  }

  await applyStoredMemory(context);

  const { state, taskStore, database } = context;
  const { record, isTaskLost } = buildRecord(state.read(), taskStore.getMachine());

  await database.create(record);

  if (toggle !== context.toggleCount) {
    return;
  }

  state.publish({
    isPersistent: true,
    isTurningOn: false,
    hasStorageFailed: isTaskLost,
    hasEraseFailed: false,
    hasRestoreFailed: false,
    isSavedMemoryUnread: false,
    isDeletedElsewhere: false,
  });
}

export async function discardStored(context: MemoryContext): Promise<boolean> {
  context.toggleCount += 1;
  context.marker.mark();
  context.state.publish({
    isPersistent: false,
    isTurningOn: false,
    hasStorageFailed: false,
    hasEraseFailed: false,
    isDeletedElsewhere: false,
    parkedTask: null,
  });

  const isRemoved = await context.enqueue(async () => {
    context.state.publish({ isPersistent: false });
    await removeStored(context);
  });

  context.state.publish({ hasEraseFailed: !isRemoved });

  return isRemoved;
}

async function removeStored(context: MemoryContext): Promise<void> {
  await context.database.remove();
  context.marker.clear();
}
