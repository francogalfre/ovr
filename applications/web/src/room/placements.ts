import type { RoomPlacement } from "@/room/schema/paint";
import type { RoomSceneDependencies } from "@/room/schema/scene";

export function listRoomPlacements(
  dependencies: RoomSceneDependencies,
  isTracking: boolean,
): RoomPlacement[] {
  const { drawingStore, solidStore } = dependencies;

  return drawingStore.getDrawings().flatMap(({ drawing, isVisible }) => {
    const solid = solidStore.findSolid(drawing.id);

    if (solid === null || solid.anchor.kind !== "room") {
      return [];
    }

    const { spot, widthInUnits, turn, label, isBuilding, panel } = solid.anchor;

    return [
      {
        id: drawing.id,
        model: solid.model,
        spot,
        widthInUnits,
        turn,
        label,
        isVisible: isVisible && isTracking,
        isBuilding: isBuilding === true,
        panel: panel ?? null,
      },
    ];
  });
}
