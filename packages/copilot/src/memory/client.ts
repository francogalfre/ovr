import { handsStore } from "@ovr/drawing/hands/store";
import { drawingStore } from "@ovr/drawing/overlay/store";
import { findBrowserStorage } from "@ovr/copilot/preference/storage";
import { debugLogs } from "@ovr/copilot/debug/client";
import { endSearchWhenMemoryIsErased } from "@ovr/copilot/find/owner";
import { searchStore } from "@ovr/copilot/find/store";
import { taskStore } from "@ovr/copilot/guide/store";
import { keyStore } from "@ovr/copilot/key/store";
import { createMemoryDatabase } from "@ovr/copilot/memory/database";
import { eraseEverything } from "@ovr/copilot/memory/erase";
import type { MemoryPorts } from "@ovr/copilot/memory/schema";
import { createEraseMarker } from "@ovr/copilot/memory/marker";
import { createMemoryStore } from "@ovr/copilot/memory/store";
import { preferenceStore } from "@ovr/copilot/preference/store";
import { removeStepDrawings } from "@ovr/copilot/tools/step";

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
