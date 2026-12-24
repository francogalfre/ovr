import { discardStored, restoreMemory, turnMemoryOn } from "@ovr/copilot/memory/persistence";
import { saveMemory } from "@ovr/copilot/memory/save";
import type { MemoryContext, MemoryStore, MemoryStoreRequest } from "@ovr/copilot/memory/schema";
import { addRemembered, EMPTY_SNAPSHOT } from "@ovr/copilot/memory/snapshot";
import { createMemoryState, createWriteQueue } from "@ovr/copilot/memory/state";

export function createMemoryStore(request: MemoryStoreRequest): MemoryStore {
  const context = createContext(request);
  const { state, taskStore } = context;

  taskStore.subscribe(() => {
    state.publish({ parkedTask: null });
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
    endConversation: () => endConversation(context),
  };
}

function createContext(request: MemoryStoreRequest): MemoryContext {
  return {
    ...request,
    state: createMemoryState(),
    enqueue: createWriteQueue(),
    toggleCount: 0,
    isSessionStarted: false,
  };
}

function endConversation({ state, taskStore }: MemoryContext): void {
  const { isPersistent, isTurningOn } = state.read();

  if (!isPersistent && !isTurningOn) {
    taskStore.setMachine(null);
  }
}

async function eraseMemory(context: MemoryContext): Promise<boolean> {
  if (context.state.read().isErasing) {
    return false;
  }

  context.state.publish({ isErasing: true });

  const isRemoved = await discardStored(context);

  context.state.publish({ isErasing: false });

  if (isRemoved) {
    context.state.publish(EMPTY_SNAPSHOT);
    context.taskStore.setMachine(null);
  }

  return isRemoved;
}
