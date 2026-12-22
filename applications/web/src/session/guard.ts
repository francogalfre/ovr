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
    addDrawing: (drawing) => whenCurrent(() => drawingStore.addDrawing(drawing)),
    keepDrawing: (id) => whenCurrent(() => drawingStore.keepDrawing(id)),
    clearDrawings: () => whenCurrent(drawingStore.clearDrawings),
  };
}
