import { describe, expect, test } from "bun:test";

import type { ToolDependencies } from "@/tools/schema";
import { listRoomPlacements } from "@/room/placements";
import { listRoomObjects } from "@/room/register";

import { createReadyRoom, CANVAS_SIZE, LOOKING_DOWN_POSE, TABLE_POINTS } from "@tests/room/fakes";
import { createSceneBoard, startShow } from "@tests/solid/building";

function roomObjects(harness: ReturnType<typeof startShow>["harness"]) {
  return listRoomObjects(harness.dependencies);
}

function roomPlacements(harness: ReturnType<typeof startShow>["harness"]) {
  return listRoomPlacements(harness.dependencies, true);
}

function startRoomShow(overrides: Partial<ToolDependencies> = {}) {
  const room = createReadyRoom();

  return { room, show: startShow({ room, ...overrides }) };
}

describe("objects that stay in the room", () => {
  test("places the finished object at the spot chosen at the start", async () => {
    const scenes = createSceneBoard();
    const { room, show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { harness, show, answerNow } = setup;
    const output = show([{ name: "a teapot", centimeters: 30 }]);

    await Bun.sleep(1);
    const [placeholder] = roomObjects(harness);
    const spot = placeholder?.anchor.spot;

    expect(placeholder?.anchor.isBuilding).toBe(true);
    expect(roomPlacements(harness)[0]?.isBuilding).toBe(true);
    expect(roomPlacements(harness)[0]?.spot).toEqual(spot);

    room.recordPose(
      { position: [2, 1.4, 1], rotation: [0, 0, 0, 1], projection: LOOKING_DOWN_POSE.projection },
      CANVAS_SIZE,
    );
    answerNow();
    expect(await output).toMatchObject({
      building: ["a teapot"],
      buildingInRoom: ["a teapot"],
    });
    expect(await output).not.toHaveProperty("inRoom");

    scenes.build("a teapot");
    await Bun.sleep(1);
    const [placed] = roomObjects(harness);

    expect(placed?.anchor.isBuilding).toBeUndefined();
    expect(placed?.anchor.spot).toEqual(spot);
    expect(placed?.anchor.widthInUnits).toBeCloseTo(0.3);
    expect(roomPlacements(harness)[0]?.isBuilding).toBe(false);
  });

  test("reports ready objects in the room", async () => {
    const scenes = createSceneBoard();
    const { show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { harness, show } = setup;
    const output = show([{ name: "a teapot" }]);

    await Bun.sleep(1);
    scenes.build("a teapot");

    expect(await output).toMatchObject({ shown: ["a teapot"], inRoom: ["a teapot"] });
    expect(roomObjects(harness)).toHaveLength(1);
  });

  test("tries the surface once more when the object is ready", async () => {
    const scenes = createSceneBoard();
    const { room, show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { harness, show, answerNow } = setup;

    room.connectPoints(() => []);
    const output = show([{ name: "a teapot" }]);

    await Bun.sleep(1);
    answerNow();
    const early = await output;

    expect(early).toMatchObject({ building: ["a teapot"] });
    expect(early).not.toHaveProperty("buildingInRoom");

    room.connectPoints(() => TABLE_POINTS);
    scenes.build("a teapot");
    await Bun.sleep(1);

    expect(roomObjects(harness)).toHaveLength(1);
    expect(roomPlacements(harness)[0]?.isBuilding).toBe(false);
  });

  test("shows the object on screen with noSurface when no surface is found", async () => {
    const scenes = createSceneBoard();
    const { room, show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { harness, show } = setup;

    room.connectPoints(() => []);
    const output = show([{ name: "a teapot" }]);

    await Bun.sleep(1);
    scenes.build("a teapot");

    expect(await output).toMatchObject({ shown: ["a teapot"], noSurface: true });
    expect(roomObjects(harness)).toEqual([]);
    expect(harness.dependencies.solidStore.findSolid("call-1-object-1")?.anchor.kind).toBe(
      "figure",
    );
  });
});
