import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

export function guardDrawingStore(
  drawingStore: DrawingStore,
  isCurrentSession: () => boolean,
): DrawingStore {
  function whenCurrent(run: () => void): void {
    if (isCurrentSession()) {
      run();
    }
  }

  return {
    ...drawingStore,
    addDrawing: (drawing, reference) =>
      whenCurrent(() => drawingStore.addDrawing(drawing, reference)),
    keepDrawing: (id) => whenCurrent(() => drawingStore.keepDrawing(id)),
    removeDrawing: (id) => whenCurrent(() => drawingStore.removeDrawing(id)),
    clearDrawings: () => whenCurrent(drawingStore.clearDrawings),
  };
}
