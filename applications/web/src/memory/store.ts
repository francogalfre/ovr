import { discardStored, restoreMemory, turnMemoryOn } from "@/memory/persistence";
import { saveMemory } from "@/memory/save";
import type { MemoryContext, MemoryStore, MemoryStoreRequest } from "@/memory/schema";
import { addRemembered, EMPTY_SNAPSHOT } from "@/memory/snapshot";
import { createMemoryState, createWriteQueue } from "@/memory/state";

export function createMemoryStore(request: MemoryStoreRequest): MemoryStore {
  const context = createContext(request);
  const { state, taskStore } = context;

  taskStore.subscribe(() => {
    context.parkedTask = null;
    void saveMemory(context);
  });

  return {
    getSnapshot: state.read,
    subscribe: state.subscribe,
    restore: () => restoreMemory(context),
    remember: (remembered) => {
      state.publish(addRemembered(state.read(), remembered));

      return saveMemory(context);
    },
    deleteFact: async (fact) => {
      state.publish({ facts: state.read().facts.filter((known) => known !== fact) });
      await saveMemory(context);
    },
    deleteTask: () => taskStore.setMachine(null),
    setPersistent: async (isPersistent) => {
      await (isPersistent ? turnMemoryOn(context) : discardStored(context));
    },
    erase: () => eraseMemory(context),
    noteSessionStart: () => {
      context.isSessionStarted = true;
    },
    endConversation: () => {
      if (!state.read().isPersistent) {
        taskStore.setMachine(null);
      }
    },
  };
}

function createContext(request: MemoryStoreRequest): MemoryContext {
  return {
    ...request,
    state: createMemoryState(),
    enqueue: createWriteQueue(),
    parkedTask: null,
    isSessionStarted: false,
  };
}

async function eraseMemory(context: MemoryContext): Promise<boolean> {
  const isRemoved = await discardStored(context);

  if (isRemoved) {
    context.parkedTask = null;
    context.state.publish(EMPTY_SNAPSHOT);
    context.taskStore.setMachine(null);
  }

  return isRemoved;
}
