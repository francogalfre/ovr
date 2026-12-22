import { debugLogs } from "@/debug/client";
import { taskStore } from "@/guide/store";
import { keyStore } from "@/key/store";
import { createMemoryDatabase } from "@/memory/database";
import { eraseEverything } from "@/memory/erase";
import type { MemoryPorts } from "@/memory/schema";
import { createMemoryStore } from "@/memory/store";
import { drawingStore } from "@/overlay/store";
import { preferenceStore } from "@/preference/store";

export const memoryStore = createMemoryStore({
  database: createMemoryDatabase(globalThis.indexedDB),
  taskStore,
});

export const memoryPorts: MemoryPorts = {
  memoryStore,
  taskStore,
  eraseEverything: () =>
    eraseEverything({
      memoryStore,
      keyStore,
      preferenceStore,
      clearDrawings: drawingStore.clearDrawings,
      clearLogs: () => debugLogs.clear(),
    }),
};
