import { beforeAll, describe, expect, test } from "bun:test";

import type { RoomView } from "@ovr/drawing/room/geometry";
import { pointFound } from "@ovr/drawing/tests/overlay/harness";
import { BOX_PIECE } from "@ovr/drawing/tests/solid/fakes";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";

import { selectDestination } from "@/room/destination";
import { listRoomPlacements } from "@/room/placements";
import { listRoomObjects } from "@/room/register";
import { findSpot } from "@/room/spot";
import { createReadyRoom, CANVAS_SIZE, LOOKING_DOWN_POSE, TABLE_POINTS } from "@tests/room/fakes";
import { loadRoomModules } from "@tests/room/modules";
import { createSceneBoard, startShow } from "@tests/drawing/solid/building";

const FRAME = {
  width: 8,
  height: 8,
  pixels: Uint8Array.from({ length: 64 }, (_, index) => (index % 2 ? 200 : 40)),
};

const CAPTURE_POSE = {
  ...LOOKING_DOWN_POSE,
  position: [0.2, 1.4, 0.1],
} as const;

const ANSWER_POSE = {
  ...LOOKING_DOWN_POSE,
  position: [0.5, 1.4, 0.3],
} as const;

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

beforeAll(loadRoomModules);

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

  test.each([
    ["es-AR", "No encontré una superficie. Apuntá a una mesa o al piso y pedímelo de nuevo."],
    ["en-US", "I could not find a surface. Point at a table or the floor and ask again."],
  ])(
    "shows one caption when a late room object falls back to the screen (%s)",
    async (language, caption) => {
      const scenes = createSceneBoard();
      const { room, show: setup } = startRoomShow({
        findScene: scenes.findScene,
        language,
      });
      const { harness, notices, show, answerNow } = setup;

      room.connectPoints(() => []);
      const output = show([{ name: "a teapot" }, { name: "a lamp" }]);

      await Bun.sleep(1);
      answerNow();
      expect(await output).toMatchObject({ building: ["a teapot", "a lamp"] });

      scenes.build("a teapot");
      scenes.build("a lamp");
      await Bun.sleep(1);

      expect(notices).toEqual([caption]);
      expect(roomObjects(harness)).toEqual([]);
    },
  );

  test("places a target object with the pose of the captured frame", async () => {
    const room = createReadyRoom();
    let expectedSpot: readonly [number, number, number] | undefined;
    const { harness, show } = startShow({
      room,
      findScene: async () => [BOX_PIECE],
      captureReference: () => {
        room.recordPose(CAPTURE_POSE, CANVAS_SIZE);
        const view: RoomView | null = room.readView();
        const spot =
          view === null
            ? null
            : findSpot(
                selectDestination({
                  view,
                  videoSize: { width: 1280, height: 720 },
                  point: { x: 500, y: 500 },
                }),
              );
        expectedSpot = spot?.spot;

        return FRAME;
      },
      findPoints: async () => {
        room.recordPose(ANSWER_POSE, CANVAS_SIZE);

        return { found: [pointFound("desk", 500, 500)] };
      },
    });

    await show([{ name: "a teapot", target: "desk" }]);
    const placed = roomObjects(harness)[0]?.anchor.spot;

    expect(placed).toEqual(expectedSpot);
  });
});
