import { createRoomShelf } from "@ovr/drawing/room/shelf";
import { drawingStore } from "@ovr/drawing/overlay/store";
import { solidStore } from "@ovr/drawing/solid/store";

import { removeRoomObject } from "@/room/place";
import { addRoomObject, listRoomObjects } from "@/room/register";
import { roomStore } from "@/room/store";

const DEPENDENCIES = { drawingStore, solidStore };

export const roomShelf = createRoomShelf({
  list: () => listRoomObjects(DEPENDENCIES),
  remove: (id) => removeRoomObject(id, DEPENDENCIES),
  add: (object) => addRoomObject(DEPENDENCIES, object),
  readPose: roomStore.readPose,
  readClearCount: solidStore.readClearCount,
});
