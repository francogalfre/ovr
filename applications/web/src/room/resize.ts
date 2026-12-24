import type { ToolDependencies } from "@ovr/copilot/tools/schema";

import type { RoomObject } from "@/room/schema/scene";

export function resizeRoomObjects(
  found: readonly RoomObject[],
  factor: number,
  { solidStore, drawingStore }: ToolDependencies,
): void {
  for (const { id, anchor, model } of found) {
    solidStore.addSolid(id, {
      model,
      anchor: { ...anchor, widthInUnits: anchor.widthInUnits * factor },
    });
    drawingStore.keepDrawing(id);
  }
}
