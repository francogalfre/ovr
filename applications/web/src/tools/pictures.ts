import type { Drawing, DrawingStore } from "@ovr/contracts/overlay/drawing";

export function isScreenPicture(drawing: Drawing): boolean {
  return drawing.kind === "diagram" || (drawing.kind === "figure" && !!drawing.isScreenPicture);
}

export function removeScreenPictures(drawingStore: DrawingStore): void {
  for (const { drawing } of drawingStore.getDrawings()) {
    if (isScreenPicture(drawing)) {
      drawingStore.removeDrawing(drawing.id);
    }
  }
}
