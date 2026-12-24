import { handsStore } from "@ovr/drawing/hands/store";
import { drawingStore } from "@ovr/drawing/overlay/store";

import { findBrowserStorage } from "@/browser/storage";
import { debugLogs } from "@/debug/client";
import { endSearchWhenMemoryIsErased } from "@/find/owner";
import { searchStore } from "@/find/store";
import { taskStore } from "@/guide/store";
import { keyStore } from "@/key/store";
import { createMemoryDatabase } from "@/memory/database";
import { eraseEverything } from "@/memory/erase";
import type { MemoryPorts } from "@/memory/schema";
import { createEraseMarker } from "@/memory/marker";
import { createMemoryStore } from "@/memory/store";
import { preferenceStore } from "@/preference/store";
import { removeStepDrawings } from "@/tools/step";

export const memoryStore = createMemoryStore({
  database: createMemoryDatabase(globalThis.indexedDB),
  taskStore,
  marker: createEraseMarker(findBrowserStorage()),
});

endSearchWhenMemoryIsErased(searchStore, memoryStore);

export const memoryPorts: MemoryPorts = {
  memoryStore,
  taskStore,
  deleteTask: () => {
    memoryStore.deleteTask();
    removeStepDrawings(drawingStore);
  },
  eraseEverything: () =>
    eraseEverything({
      memoryStore,
      keyStore,
      preferenceStore,
      clearDrawings: () => {
        drawingStore.clearDrawings();
        handsStore.forgetShow();
      },
      clearLogs: () => debugLogs.clear(),
    }),
};
