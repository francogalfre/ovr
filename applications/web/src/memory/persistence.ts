import { applyStoredMemory } from "@/memory/restore";
import { saveMemory } from "@/memory/save";
import type { MemoryContext } from "@/memory/schema";
import { buildRecord } from "@/memory/snapshot";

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
    context.state.publish({ hasRestoreFailed: true });
  }

  if (wasFound) {
    await saveMemory(context);
  }
}

export async function turnMemoryOn(context: MemoryContext): Promise<void> {
  context.state.publish({ isPersistent: true, hasStorageFailed: false });

  const isDone = await context.enqueue(async () => {
    if (context.marker.isPending()) {
      await removeStored(context);
    }

    await applyStoredMemory(context);

    const { state, taskStore, parkedTask } = context;
    const { record, isTaskLost } = buildRecord(state.read(), taskStore.getMachine(), parkedTask);

    await context.database.create(record);
    state.publish({ hasStorageFailed: isTaskLost, hasRestoreFailed: false });
  });

  if (!isDone) {
    context.state.publish({ isPersistent: false, hasStorageFailed: true });
  }
}

export async function discardStored(context: MemoryContext): Promise<boolean> {
  context.marker.mark();
  context.state.publish({ isPersistent: false, hasStorageFailed: false, hasEraseFailed: false });

  const isRemoved = await context.enqueue(() => removeStored(context));

  context.state.publish({ hasEraseFailed: !isRemoved });

  return isRemoved;
}

async function removeStored(context: MemoryContext): Promise<void> {
  await context.database.remove();
  context.marker.clear();
}
