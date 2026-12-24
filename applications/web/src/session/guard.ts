import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

export function guardDrawingStore(
  drawingStore: DrawingStore,
  isCurrentSession: () => boolean,
  isSameCamera: () => boolean,
): DrawingStore {
  function whenCurrent(run: () => void): void {
    if (isCurrentSession()) {
      run();
    }
  }

  return {
    ...drawingStore,
    addDrawing: (drawing, reference) =>
      whenCurrent(() => {
        if (drawing.kind === "diagram" || isSameCamera()) {
          drawingStore.addDrawing(drawing, reference);
        }
      }),
    keepDrawing: (id) => whenCurrent(() => drawingStore.keepDrawing(id)),
    renewDrawing: (id) => whenCurrent(() => drawingStore.renewDrawing(id)),
    removeDrawing: (id) => whenCurrent(() => drawingStore.removeDrawing(id)),
    clearDrawings: () => whenCurrent(drawingStore.clearDrawings),
  };
}
