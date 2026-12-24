import { describe, expect, test } from "bun:test";

import { Group } from "three";

import { createDrawingStore } from "@ovr/drawing/overlay/store";
import { createSolidStore } from "@ovr/drawing/solid/store";

import { listRoomPlacements } from "@/room/placements";
import { addRoomObject } from "@/room/register";

function createRoomScene() {
  const drawingStore = createDrawingStore(() => 0);
  const solidStore = createSolidStore();
  const dependencies = { drawingStore, solidStore };

  addRoomObject(dependencies, {
    id: "call-room-1",
    model: new Group(),
    anchor: {
      kind: "room",
      name: "a cube",
      label: "a cube",
      spot: [0, 0, -0.6],
      widthInUnits: 0.15,
      turn: 0,
    },
  });

  return dependencies;
}

describe("listRoomPlacements", () => {
  test("shows the objects while tracking is valid", () => {
    const placements = listRoomPlacements(createRoomScene(), true);

    expect(placements).toHaveLength(1);
    expect(placements[0]?.isVisible).toBe(true);
  });

  test("hides the objects while tracking is lost", () => {
    const placements = listRoomPlacements(createRoomScene(), false);

    expect(placements).toHaveLength(1);
    expect(placements[0]?.isVisible).toBe(false);
  });
});
