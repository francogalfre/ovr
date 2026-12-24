import type { StoredTask } from "@ovr/contracts/memory/schema";
import { resume } from "@ovr/shared/guide/machine";
import type { MemoryContext } from "@ovr/copilot/memory/schema";
import { mergeRecord } from "@ovr/copilot/memory/snapshot";

export async function applyStoredMemory(context: MemoryContext): Promise<boolean> {
  const load = await context.database.load();

  if (load.status === "newer") {
    throw new Error("The stored memory is from a newer version");
  }

  if (load.status === "absent") {
    return false;
  }

  const { record } = load;

  context.state.publish({ ...mergeRecord(context.state.read(), record), isPersistent: true });
  applyStoredTask(context, record.task);

  return true;
}

function applyStoredTask(context: MemoryContext, stored: StoredTask | null): void {
  const { taskStore } = context;

  if (stored === null || taskStore.getChangeCount() > 0) {
    return;
  }

  if (context.isSessionStarted) {
    context.state.publish({ parkedTask: stored });
    return;
  }

  taskStore.setMachine(resume(stored.task, stored.stepIndex));
}
