import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

export function answerClearToolCall(drawingStore: DrawingStore): LiveToolOutput {
  const cleared = drawingStore.getDrawings().length;

  drawingStore.clearDrawings();

  return { cleared };
}
