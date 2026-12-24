import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

export function dropCameraDrawings(drawingStore: DrawingStore): void {
  for (const { drawing } of drawingStore.getDrawings()) {
    if (drawing.kind !== "diagram") {
      drawingStore.removeDrawing(drawing.id);
    }
  }
}
