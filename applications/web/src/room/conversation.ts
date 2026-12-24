import { createRoomKeeper } from "@ovr/drawing/room/keeper";
import type { RoomKeeper } from "@ovr/drawing/room/keeper";
import { createRoomShelf } from "@ovr/drawing/room/shelf";
import { drawingStore } from "@ovr/drawing/overlay/store";
import { solidStore } from "@ovr/drawing/solid/store";

import { removeRoomObject } from "@/room/place";
import { addRoomObject, listRoomObjects } from "@/room/register";
import { roomStore } from "@/room/store";

const DEPENDENCIES = { drawingStore, solidStore };

let keeper: RoomKeeper | null = null;

export function readRoomKeeper(): RoomKeeper {
  keeper ??= createRoomKeeper({
    store: roomStore,
    document,
    shelf: createRoomShelf({
      list: () => listRoomObjects(DEPENDENCIES),
      remove: (id) => removeRoomObject(id, DEPENDENCIES),
      add: (object) => addRoomObject(DEPENDENCIES, object),
      readPose: roomStore.readPose,
      readClearCount: solidStore.readClearCount,
    }),
  });

  return keeper;
}
