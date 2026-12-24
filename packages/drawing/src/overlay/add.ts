import type { Span } from "@ovr/observability/schema";
import type { Drawing, DrawingStore } from "@ovr/contracts/overlay/drawing";

import { assignInks, recolorMarks } from "@ovr/drawing/overlay/ink";
import { replaceMarked } from "@ovr/drawing/overlay/replace";
import type { DrawingAddition } from "@ovr/drawing/overlay/contract";

export function addDrawings(addition: DrawingAddition, store: DrawingStore, parent: Span): void {
  const span = parent.span("overlay.store", { count: addition.drawings.length });

  try {
    recolorMarks(addition.drawings, store);

    const inked = assignInks(addition.drawings, store.getDrawings());
    const { drawings, reusedIds } = replaceMarked(inked, store);

    for (const drawing of drawings) {
      addDrawing(drawing, addition, store);
    }

    for (const id of reusedIds) {
      store.renewDrawing(id);
    }

    span.end({
      addedIds: drawings.map((drawing) => drawing.id),
      kinds: drawings.map((drawing) => drawing.kind),
      replacedIds: reusedIds,
    });
    parent.diagnostic("overlay.drawings", {
      drawings: drawings.map(({ id, kind, target, style }) => ({ id, kind, target, style })),
    });
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Could not add the drawings"));
    throw error;
  }
}

function addDrawing(drawing: Drawing, addition: DrawingAddition, store: DrawingStore): void {
  store.addDrawing(drawing, addition.reference);

  if (addition.shouldKeep) {
    store.keepDrawing(drawing.id);
  }
}
