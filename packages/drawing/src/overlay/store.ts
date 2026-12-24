import type {
  Drawing,
  DrawingEntry,
  DrawingStore,
  ReferenceFrame,
} from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { FigureColor } from "@ovr/contracts/overlay/figures";

import type { DrawingStoreState } from "@ovr/drawing/overlay/contract";
import {
  DRAWING_FADE_OUT_IN_MILLISECONDS,
  DRAWING_LIFETIME_IN_MILLISECONDS,
} from "@ovr/drawing/overlay/limits";
import { swingBox } from "@ovr/drawing/overlay/swing";

function notifyListeners(state: DrawingStoreState): void {
  for (const listener of state.listeners) {
    listener();
  }
}

function setEntries(state: DrawingStoreState, nextEntries: readonly DrawingEntry[]): void {
  state.entries = nextEntries;
  notifyListeners(state);
}

function changeVisibility(
  entry: DrawingEntry,
  isVisible: boolean,
  nowInMilliseconds: number,
): DrawingEntry {
  if (entry.isVisible === isVisible) {
    return entry;
  }

  return { ...entry, isVisible, visibilityChangedAtInMilliseconds: nowInMilliseconds };
}

function replaceDrawing(
  entry: DrawingEntry,
  drawing: Drawing,
  nowInMilliseconds: number,
  shouldMorph: boolean,
): DrawingEntry {
  const visible = changeVisibility(entry, true, nowInMilliseconds);

  if (drawing.kind === "box") {
    return swingBox(visible, drawing, nowInMilliseconds);
  }

  const replaced = { ...visible, drawing };

  if (!shouldMorph || entry.drawing.kind !== "outline" || drawing.kind !== "outline") {
    return replaced;
  }

  if (areRingsEqual(entry.drawing.points, drawing.points)) {
    return replaced;
  }

  return {
    ...replaced,
    morph: { points: entry.drawing.points, startedAtInMilliseconds: nowInMilliseconds },
  };
}

function areRingsEqual(
  first: readonly NormalizedPoint[],
  second: readonly NormalizedPoint[],
): boolean {
  return (
    first.length === second.length &&
    first.every((point, index) => point.x === second[index]?.x && point.y === second[index]?.y)
  );
}

function addDrawing(
  state: DrawingStoreState,
  drawing: Drawing,
  reference: ReferenceFrame | null,
): void {
  const createdAtInMilliseconds = state.clock();
  const newEntry: DrawingEntry = {
    drawing,
    createdAtInMilliseconds,
    expiresAtInMilliseconds: createdAtInMilliseconds + DRAWING_LIFETIME_IN_MILLISECONDS,
    isVisible: true,
  };
  const hasExistingDrawing = state.entries.some((entry) => entry.drawing.id === drawing.id);

  if (reference !== null) {
    state.referencesById.set(drawing.id, reference);
  }

  if (hasExistingDrawing) {
    setEntries(
      state,
      state.entries.map((entry) => {
        if (entry.drawing.id !== drawing.id) {
          return entry;
        }

        const replaced = replaceDrawing(entry, drawing, createdAtInMilliseconds, true);

        return reference === null ? replaced : clearMatchedShare(replaced);
      }),
    );
    return;
  }

  setEntries(state, [...state.entries, newEntry]);
}

function clearMatchedShare(entry: DrawingEntry): DrawingEntry {
  if (entry.matchedShare === undefined) {
    return entry;
  }

  const cleared = { ...entry };

  delete cleared.matchedShare;

  return cleared;
}

function updateDrawing(state: DrawingStoreState, drawing: Drawing, matchedShare?: number): void {
  const hasMatchingDrawing = state.entries.some((entry) => entry.drawing.id === drawing.id);

  if (!hasMatchingDrawing) {
    return;
  }

  setEntries(
    state,
    state.entries.map((entry) => {
      if (entry.drawing.id !== drawing.id) {
        return entry;
      }

      const replaced = replaceDrawing(entry, drawing, state.clock(), false);

      return matchedShare === undefined ? replaced : { ...replaced, matchedShare };
    }),
  );
}

function recolorDrawing(state: DrawingStoreState, id: string, color: FigureColor): void {
  setEntries(
    state,
    state.entries.map((entry) =>
      entry.drawing.id === id ? { ...entry, drawing: { ...entry.drawing, color } } : entry,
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
      entry.drawing.id === id ? changeVisibility(entry, false, state.clock()) : entry,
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

  state.referencesById.delete(id);
  setEntries(
    state,
    state.entries.filter((entry) => entry.drawing.id !== id),
  );
}

function clearDrawings(state: DrawingStoreState): void {
  if (state.entries.length === 0) {
    return;
  }

  state.referencesById.clear();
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

  forgetExpiredReferences(state, remainingEntries);
  setEntries(state, remainingEntries);
}

function forgetExpiredReferences(
  state: DrawingStoreState,
  remainingEntries: readonly DrawingEntry[],
): void {
  const remainingIds = new Set(remainingEntries.map((entry) => entry.drawing.id));

  for (const id of state.referencesById.keys()) {
    if (!remainingIds.has(id)) {
      state.referencesById.delete(id);
    }
  }
}

function takeReference(state: DrawingStoreState, id: string): ReferenceFrame | null {
  const reference = state.referencesById.get(id) ?? null;

  state.referencesById.delete(id);

  return reference;
}

function subscribe(state: DrawingStoreState, listener: () => void): () => void {
  state.listeners.add(listener);

  return function unsubscribe(): void {
    state.listeners.delete(listener);
  };
}

export function createDrawingStore(clock: () => number): DrawingStore {
  const state: DrawingStoreState = {
    entries: [],
    listeners: new Set(),
    clock,
    referencesById: new Map(),
  };

  return {
    addDrawing: (drawing: Drawing, reference: ReferenceFrame | null = null) =>
      addDrawing(state, drawing, reference),
    takeReference: (id: string) => takeReference(state, id),
    updateDrawing: (drawing: Drawing, matchedShare?: number) =>
      updateDrawing(state, drawing, matchedShare),
    recolorDrawing: (id: string, color: FigureColor) => recolorDrawing(state, id, color),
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
