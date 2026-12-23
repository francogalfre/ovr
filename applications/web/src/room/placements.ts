import type { RoomPlacement, RoomSceneDependencies } from "@/room/schema";

export function listRoomPlacements(dependencies: RoomSceneDependencies): RoomPlacement[] {
  const { drawingStore, solidStore } = dependencies;

  return drawingStore.getDrawings().flatMap(({ drawing, isVisible }) => {
    const solid = solidStore.findSolid(drawing.id);

    if (solid === null || solid.anchor.kind !== "room") {
      return [];
    }

    const { spot, widthInUnits, turn, label } = solid.anchor;

    return [{ id: drawing.id, model: solid.model, spot, widthInUnits, turn, label, isVisible }];
  });
}
