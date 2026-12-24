import { createRoomKeeper } from "@ovr/drawing/room/keeper";
import type { KeeperShelf, RoomKeeper } from "@ovr/drawing/room/keeper";

import { roomStore } from "@/room/store";

let keeper: RoomKeeper | null = null;

let shelf: KeeperShelf = { stash: () => {}, restore: () => {}, empty: () => {} };

export function attachRoomShelf(next: KeeperShelf): void {
  shelf = next;
}

export function readRoomKeeper(): RoomKeeper {
  keeper ??= createRoomKeeper({
    store: roomStore,
    document,
    shelf: {
      stash: () => shelf.stash(),
      restore: () => shelf.restore(),
      empty: () => shelf.empty(),
    },
  });

  return keeper;
}
