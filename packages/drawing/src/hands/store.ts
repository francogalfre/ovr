// What each pair of hands shows, by the id of the invisible mark it stands on. The mark carries the
// place, the tracking, the lifetime and every way of being removed.
import type { HandAction, HandOrder } from "@ovr/contracts/hands/schema";
import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

import type { HandsShow } from "@ovr/drawing/hands/schema";
import { isAnchor } from "@ovr/drawing/overlay/anchor";

export type HandsEntry = {
  action: HandAction;
  showId: string;
  order: HandOrder;
  index: number;
};

export type HandsStore = {
  begin: () => number;
  isCurrent: (generation: number) => boolean;
  add: (drawingId: string, entry: HandsEntry) => void;
  find: (drawingId: string) => HandsEntry | null;
  remove: (drawingId: string) => void;
  listIds: () => string[];
  keepShow: (show: HandsShow) => void;
  readShow: () => HandsShow | null;
  forgetShow: () => void;
};

export function createHandsStore(): HandsStore {
  const entries = new Map<string, HandsEntry>();
  let generation = 0;
  let lastShow: HandsShow | null = null;

  return {
    begin: () => {
      generation += 1;

      return generation;
    },
    isCurrent: (asked) => asked === generation,
    add: (drawingId, entry) => {
      entries.set(drawingId, entry);
    },
    find: (drawingId) => entries.get(drawingId) ?? null,
    remove: (drawingId) => {
      entries.delete(drawingId);
    },
    listIds: () => [...entries.keys()],
    keepShow: (show) => {
      lastShow = show;
    },
    readShow: () => lastShow,
    forgetShow: () => {
      lastShow = null;
    },
  };
}

export const handsStore = createHandsStore();

export function forgetRemovedHands(drawingStore: DrawingStore, entries: HandsStore): void {
  const drawnIds = new Set(drawingStore.getDrawings().map((entry) => entry.drawing.id));

  for (const id of entries.listIds()) {
    if (!drawnIds.has(id)) {
      entries.remove(id);
    }
  }
}

export function removeHands(drawingStore: DrawingStore): void {
  for (const { drawing } of drawingStore.getDrawings()) {
    if (isAnchor(drawing)) {
      drawingStore.removeDrawing(drawing.id);
    }
  }
}
