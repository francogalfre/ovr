import { describe, expect, test } from "bun:test";

import type { RoomAnchor, RoomPose } from "@ovr/drawing/room/geometry";
import { createRoomShelf } from "@ovr/drawing/room/shelf";
import type { ShelvedObject } from "@ovr/drawing/room/shelf";

const FACING_AHEAD: RoomPose = {
  position: [0, 1.35, 0],
  rotation: [0, 0, 0, 1],
  projection: [],
};

const FACING_LEFT: RoomPose = {
  position: [2, 1.35, 1],
  rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2],
  projection: [],
};

const ANCHOR: RoomAnchor = {
  kind: "room",
  name: "a cup",
  label: "a cup",
  spot: [0, 0.7, -1],
  widthInUnits: 0.15,
  turn: 0,
};

function createShelfHarness() {
  const objects = new Map<string, ShelvedObject<string>>([
    ["one", { id: "one", anchor: ANCHOR, model: "cup" }],
  ]);
  const room = { pose: FACING_AHEAD, clearCount: 0 };
  const shelf = createRoomShelf<string>({
    list: () => [...objects.values()],
    remove: (id) => objects.delete(id),
    add: (object) => objects.set(object.id, object),
    readPose: () => room.pose,
    readClearCount: () => room.clearCount,
  });

  return { shelf, objects, room };
}

describe("createRoomShelf", () => {
  test("puts things back in front of the new view", () => {
    const { shelf, objects, room } = createShelfHarness();

    shelf.stash();
    expect(objects.size).toBe(0);
    room.pose = FACING_LEFT;
    shelf.restore();
    const [x, y, z] = objects.get("one")?.anchor.spot ?? [0, 0, 0];

    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(0.7);
    expect(z).toBeCloseTo(1);
  });

  test("puts nothing back after the screen was cleared or the conversation ended", () => {
    const { shelf, objects, room } = createShelfHarness();

    shelf.stash();
    room.clearCount += 1;
    shelf.restore();

    expect(objects.size).toBe(0);
  });
});
