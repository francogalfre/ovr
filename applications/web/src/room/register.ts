import { normalizeTarget } from "@ovr/drawing/overlay/targets";

import type { RoomObject, RoomSceneDependencies } from "@/room/schema/scene";

export function listRoomObjects({ drawingStore, solidStore }: RoomSceneDependencies): RoomObject[] {
  return drawingStore.getDrawings().flatMap(({ drawing }) => {
    const solid = solidStore.findSolid(drawing.id);

    return solid === null || solid.anchor.kind !== "room"
      ? []
      : [{ id: drawing.id, anchor: solid.anchor, model: solid.model }];
  });
}

export function findRoomObjects(dependencies: RoomSceneDependencies, name: string): RoomObject[] {
  const wanted = normalizeTarget(name);

  return listRoomObjects(dependencies).filter(({ anchor }) =>
    [anchor.name, anchor.label].some((known) => normalizeTarget(known) === wanted),
  );
}

export function addRoomObject(dependencies: RoomSceneDependencies, object: RoomObject): boolean {
  const { drawingStore, solidStore } = dependencies;
  const { id, anchor, model } = object;

  drawingStore.addDrawing({
    id,
    kind: "figure",
    style: "normal",
    target: anchor.name,
    figures: [],
  });

  const isDrawn = drawingStore.getDrawings().some((entry) => entry.drawing.id === id);

  if (isDrawn) {
    solidStore.addSolid(id, { model, anchor });
    drawingStore.keepDrawing(id);
  }

  return isDrawn;
}
