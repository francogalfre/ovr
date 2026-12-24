import { carryAnchors } from "@ovr/drawing/room/carry";
import type { KeeperShelf } from "@ovr/drawing/room/keeper";
import type { RoomAnchor, RoomPose } from "@ovr/drawing/room/geometry";

export type ShelvedObject<Model> = {
  id: string;
  anchor: RoomAnchor;
  model: Model;
};

export type ShelfRequest<Model> = {
  list: () => readonly ShelvedObject<Model>[];
  remove: (id: string) => void;
  add: (object: ShelvedObject<Model>) => void;
  readPose: () => RoomPose | null;
  readClearCount: () => number;
};

type Shelved<Model> = {
  objects: readonly ShelvedObject<Model>[];
  pose: RoomPose;
  clearCount: number;
};

export function createRoomShelf<Model>(request: ShelfRequest<Model>): KeeperShelf {
  let shelved: Shelved<Model> | null = null;

  return {
    stash: () => {
      const objects = request.list();
      const pose = request.readPose();

      if (objects.length === 0 || pose === null) {
        return;
      }

      shelved = { objects, pose, clearCount: request.readClearCount() };
      objects.forEach(({ id }) => request.remove(id));
    },
    restore: () => {
      const pose = request.readPose();

      if (shelved === null || pose === null) {
        return;
      }

      const { objects, clearCount, pose: from } = shelved;
      shelved = null;

      if (clearCount === request.readClearCount()) {
        putBack(request, objects, carryAnchors({ anchors: listAnchors(objects), from, to: pose }));
      }
    },
    empty: () => {
      shelved = null;
    },
  };
}

function listAnchors<Model>(objects: readonly ShelvedObject<Model>[]): RoomAnchor[] {
  return objects.map(({ anchor }) => anchor);
}

function putBack<Model>(
  { add }: ShelfRequest<Model>,
  objects: readonly ShelvedObject<Model>[],
  anchors: readonly RoomAnchor[],
): void {
  objects.forEach((object, index) => {
    add({ ...object, anchor: anchors[index] ?? object.anchor });
  });
}
