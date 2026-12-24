import type { RoomAnchor } from "@ovr/drawing/room/geometry";

import { addRoomObject, findRoomObjects } from "@/room/register";
import type {
  RoomPlaceholderRequest,
  RoomSceneDependencies,
  RoomWriteRequest,
} from "@/room/schema/scene";

export async function openRoomPlaceholder(request: RoomPlaceholderRequest): Promise<boolean> {
  const { id, callId, requested, anchor, dependencies } = request;
  const { Group } = await import("three");

  removeEarlierRoomObjects(requested.name, callId, dependencies);

  return addRoomObject(dependencies, {
    id,
    model: new Group(),
    anchor,
  });
}

export function writeRoomObject(request: RoomWriteRequest): boolean {
  const { id, callId, requested, model, anchor, dependencies } = request;

  removeEarlierRoomObjects(requested.name, callId, dependencies);

  return addRoomObject(dependencies, { id, model, anchor });
}

export function removeRoomObject(id: string, dependencies: RoomSceneDependencies): void {
  dependencies.drawingStore.removeDrawing(id);
  dependencies.solidStore.removeSolid(id);
  dependencies.solidStore.removeSign(id);
}

export function readRoomAnchor(
  id: string,
  { solidStore }: RoomSceneDependencies,
): RoomAnchor | null {
  const anchor = solidStore.findSolid(id)?.anchor;

  return anchor?.kind === "room" ? anchor : null;
}

export function settleRoomAnchor(anchor: RoomAnchor): RoomAnchor {
  const settled: RoomAnchor = {
    kind: "room",
    name: anchor.name,
    label: anchor.label,
    spot: anchor.spot,
    widthInUnits: anchor.widthInUnits,
    turn: anchor.turn,
  };

  if (anchor.target !== undefined) {
    settled.target = anchor.target;
  }

  if (anchor.panel !== undefined) {
    settled.panel = anchor.panel;
  }

  return settled;
}

function removeEarlierRoomObjects(
  name: string,
  callId: string,
  dependencies: RoomSceneDependencies,
): void {
  for (const { id } of findRoomObjects(dependencies, name)) {
    if (!id.startsWith(`${callId}-`)) {
      removeRoomObject(id, dependencies);
    }
  }
}
