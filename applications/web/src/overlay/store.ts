import type { DrawingStoreState } from "@/overlay/contract";
import {
  DRAWING_FADE_OUT_IN_MILLISECONDS,
  DRAWING_LIFETIME_IN_MILLISECONDS,
} from "@/overlay/limits";
import type { Drawing, DrawingEntry, DrawingStore } from "@ovr/contracts/overlay/drawing";

function notifyListeners(state: DrawingStoreState): void {
  for (const listener of state.listeners) {
    listener();
  }
}

function setEntries(state: DrawingStoreState, nextEntries: readonly DrawingEntry[]): void {
  state.entries = nextEntries;
  notifyListeners(state);
}

function replaceDrawing(entry: DrawingEntry, drawing: Drawing): DrawingEntry {
  return { ...entry, drawing, isVisible: true };
}

function addDrawing(state: DrawingStoreState, drawing: Drawing): void {
  const createdAtInMilliseconds = state.clock();
  const newEntry: DrawingEntry = {
    drawing,
    createdAtInMilliseconds,
    expiresAtInMilliseconds: createdAtInMilliseconds + DRAWING_LIFETIME_IN_MILLISECONDS,
    isVisible: true,
  };
  const hasExistingDrawing = state.entries.some((entry) => entry.drawing.id === drawing.id);

  if (hasExistingDrawing) {
    setEntries(
      state,
      state.entries.map((entry) =>
        entry.drawing.id === drawing.id ? replaceDrawing(entry, drawing) : entry,
      ),
    );
    return;
  }

  setEntries(state, [...state.entries, newEntry]);
}

function updateDrawing(state: DrawingStoreState, drawing: Drawing): void {
  const hasMatchingDrawing = state.entries.some((entry) => entry.drawing.id === drawing.id);

  if (!hasMatchingDrawing) {
    return;
  }

  setEntries(
    state,
    state.entries.map((entry) =>
      entry.drawing.id === drawing.id ? replaceDrawing(entry, drawing) : entry,
    ),
  );
}

function hideDrawing(state: DrawingStoreState, id: string): void {
  const hasMatchingDrawing = state.entries.some((entry) => entry.drawing.id === id);

  if (!hasMatchingDrawing) {
    return;
  }

  setEntries(
    state,
    state.entries.map((entry) =>
      entry.drawing.id === id ? { ...entry, isVisible: false } : entry,
    ),
  );
}

function keepDrawing(state: DrawingStoreState, id: string): void {
  const hasMatchingDrawing = state.entries.some((entry) => entry.drawing.id === id);

  if (!hasMatchingDrawing) {
    return;
  }

  setEntries(
    state,
    state.entries.map((entry) =>
      entry.drawing.id === id ? { ...entry, expiresAtInMilliseconds: null } : entry,
    ),
  );
}

function removeDrawing(state: DrawingStoreState, id: string): void {
  const hasMatchingDrawing = state.entries.some((entry) => entry.drawing.id === id);

  if (!hasMatchingDrawing) {
    return;
  }

  setEntries(
    state,
    state.entries.filter((entry) => entry.drawing.id !== id),
  );
}

function clearDrawings(state: DrawingStoreState): void {
  if (state.entries.length === 0) {
    return;
  }

  setEntries(state, []);
}

function removeExpiredDrawings(state: DrawingStoreState, nowInMilliseconds: number): void {
  const remainingEntries = state.entries.filter(
    (entry) =>
      entry.expiresAtInMilliseconds === null ||
      nowInMilliseconds < entry.expiresAtInMilliseconds + DRAWING_FADE_OUT_IN_MILLISECONDS,
  );

  if (remainingEntries.length === state.entries.length) {
    return;
  }

  setEntries(state, remainingEntries);
}

function subscribe(state: DrawingStoreState, listener: () => void): () => void {
  state.listeners.add(listener);

  return function unsubscribe(): void {
    state.listeners.delete(listener);
  };
}

export function createDrawingStore(clock: () => number): DrawingStore {
  const state: DrawingStoreState = { entries: [], listeners: new Set(), clock };

  return {
    addDrawing: (drawing: Drawing) => addDrawing(state, drawing),
    updateDrawing: (drawing: Drawing) => updateDrawing(state, drawing),
    hideDrawing: (id: string) => hideDrawing(state, id),
    keepDrawing: (id: string) => keepDrawing(state, id),
    removeDrawing: (id: string) => removeDrawing(state, id),
    clearDrawings: () => clearDrawings(state),
    removeExpiredDrawings: (nowInMilliseconds: number) =>
      removeExpiredDrawings(state, nowInMilliseconds),
    getDrawings: () => state.entries,
    subscribe: (listener: () => void) => subscribe(state, listener),
  };
}

export const drawingStore = createDrawingStore(() => performance.now());
