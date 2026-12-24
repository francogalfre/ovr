import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";
import type { RoomView } from "@ovr/drawing/room/geometry";
import { pointFound } from "@ovr/drawing/tests/overlay/harness";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { createToolCall } from "@ovr/copilot/tests/tools/fakes";

import { listRoomObjects } from "@/room/register";
import { selectDestination } from "@/room/destination";
import { findSpot } from "@/room/spot";
import type { RoomStore } from "@/room/schema/state";
import { CANVAS_SIZE, createReadyRoom, LOOKING_DOWN_POSE, TABLE_POINTS } from "@tests/room/fakes";
import { createToolHarness } from "@tests/session/harness";

const CUBE: JsonObject = { objects: [{ name: "a cube", emoji: "🍅", centimeters: 12 }] };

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

function createRoom(
  room: RoomStore = createReadyRoom(),
  overrides: Partial<ToolDependencies> = {},
) {
  const { dependencies } = createToolHarness({ room, ...overrides });
  const call = (name: string, argumentsObject: JsonObject) =>
    answerToolCall(createToolCall(name, argumentsObject), dependencies);
  const list = () => listRoomObjects(dependencies);

  return { dependencies, call, list, room };
}

describe("object in room mode", () => {
  test("puts the object on the surface with its real size", async () => {
    const { call, list } = createRoom();

    expect(await call("object", CUBE)).toMatchObject({ inRoom: ["a cube"] });

    const [placed] = list();

    expect(placed?.anchor.spot[1]).toBeCloseTo(0.7);
    expect(placed?.anchor.widthInUnits).toBeCloseTo(0.12);
  });

  test("uses a sensible default size when centimeters is missing", async () => {
    const { call, list } = createRoom();

    await call("object", { objects: [{ name: "a cube", emoji: "🍅" }] });
    const [placed] = list();

    expect(placed?.anchor.widthInUnits).toBeCloseTo(0.15);
  });

  test("corrects sizes when the only surface is close to the floor", async () => {
    const room = createReadyRoom();
    room.connectPoints(() => TABLE_POINTS.map(([horizontal, , depth]) => [horizontal, 0, depth]));
    const { call, list } = createRoom(room);

    await call("object", CUBE);
    const [placed] = list();

    expect(placed?.anchor.widthInUnits).toBeCloseTo(0.12 * 2.7);
  });

  test("keeps a placed object size when the room scale changes", async () => {
    const room = createReadyRoom();
    const { call, list } = createRoom(room);

    await call("object", CUBE);
    const before = list()[0]?.anchor.widthInUnits;

    room.connectPoints(() => TABLE_POINTS.map(([horizontal, , depth]) => [horizontal, 0, depth]));
    expect(list()[0]?.anchor.widthInUnits).toBe(before);
  });

  test("keeps the same place when the camera moves", async () => {
    const { call, list, room } = createRoom();

    await call("object", CUBE);
    const before = list()[0]?.anchor.spot;

    room.recordPose(
      { position: [0.4, 1.4, 0.2], rotation: [0, 0, 0, 1], projection: [] },
      { width: 390, height: 844 },
    );

    expect(list()[0]?.anchor.spot).toEqual(before);
  });

  test("replaces an earlier object with the same name", async () => {
    const { dependencies, list } = createRoom();

    await answerToolCall({ ...createToolCall("object", CUBE), callId: "first" }, dependencies);
    await answerToolCall({ ...createToolCall("object", CUBE), callId: "second" }, dependencies);

    expect(list().map((entry) => entry.id)).toEqual(["second-object-1"]);
  });

  test("shows it on screen and says so when no surface is found", async () => {
    const room = createReadyRoom();
    room.connectPoints(() => []);
    const { call, list } = createRoom(room);

    expect(await call("object", CUBE)).toMatchObject({ noSurface: true });
    expect(list()).toEqual([]);
  });

  test("goes away with clear", async () => {
    const { call, list } = createRoom();

    await call("object", CUBE);
    await call("clear", {});

    expect(list()).toEqual([]);
  });
});

describe("room tool", () => {
  test("refuses when nothing can stay in the room", async () => {
    const { dependencies } = createToolHarness();
    const call = createToolCall("room", { action: "remove", name: "a cube" });

    expect(await answerToolCall(call, dependencies)).toHaveProperty("error");
  });

  test("moves an object to another point of the view", async () => {
    const { call, list } = createRoom();

    await call("object", CUBE);
    const before = list()[0]?.anchor.spot;

    expect(await call("room", { action: "move", name: "a cube", at: { x: 800, y: 700 } })).toEqual({
      moved: "a cube",
    });
    expect(list()[0]?.anchor.spot).not.toEqual(before);
  });

  test("resizes an object bigger and smaller", async () => {
    const { call, list } = createRoom();

    await call("object", CUBE);
    const before = list()[0]?.anchor.widthInUnits ?? 0;

    expect(await call("room", { action: "resize", name: "a cube", factor: 1.5 })).toEqual({
      resized: "a cube",
      factor: 1.5,
    });
    expect(list()[0]?.anchor.widthInUnits).toBeCloseTo(before * 1.5);

    expect(await call("room", { action: "resize", name: "a cube", factor: 0.8 })).toEqual({
      resized: "a cube",
      factor: 0.8,
    });
    expect(list()[0]?.anchor.widthInUnits).toBeCloseTo(before * 1.5 * 0.8);
  });

  test("uses a small default resize factor", async () => {
    const { call, list } = createRoom();

    await call("object", CUBE);
    const before = list()[0]?.anchor.widthInUnits ?? 0;

    await call("room", { action: "resize", name: "a cube" });

    expect(list()[0]?.anchor.widthInUnits).toBeCloseTo(before * 1.25);
  });

  test("removes an object by name", async () => {
    const { call, list } = createRoom();

    await call("object", CUBE);

    expect(await call("room", { action: "remove", name: "Cube" })).toHaveProperty("error");
    expect(await call("room", { action: "remove", name: "a cube" })).toEqual({
      removed: ["a cube"],
    });
    expect(list()).toEqual([]);
  });

  test("casts a target move with the pose of the captured frame", async () => {
    const room = createReadyRoom();
    let expectedSpot: readonly [number, number, number] | undefined;
    const { call, list } = createRoom(room, {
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

    await call("object", CUBE);
    const before = list()[0]?.anchor.spot;

    expect(await call("room", { action: "move", name: "a cube", target: "desk" })).toEqual({
      moved: "a cube",
    });
    const moved = list()[0]?.anchor.spot;

    expect(moved).toEqual(expectedSpot);
    expect(moved).not.toEqual(before);
  });
});

describe("room store", () => {
  test("has no view while off or lost", () => {
    const room = createReadyRoom();

    room.reportStatus("lost");
    expect(room.readView()).toBeNull();

    room.turnOff("denied");
    expect(room.getState()).toEqual({ isOn: false, status: "off", failure: "denied", run: 1 });
  });
});

describe("sketch in the room", () => {
  const AT = { x: 500, y: 700 };

  test("keeps a drawing put on a place as a panel that faces the user", async () => {
    const { call, list, dependencies } = createRoom();

    const output = await call("sketch", { drawings: ["a plug"], at: AT });

    expect(output).toMatchObject({ drawn: ["a plug"], inRoom: ["a plug"] });
    const anchor = list()[0]?.anchor;

    expect(anchor?.panel?.toward).toEqual(dependencies.room.readView()?.position);
    expect(anchor?.panel?.figure.strokes.length).toBeGreaterThan(0);
  });

  test("keeps a drawing without a place on the screen", async () => {
    const { call, list, dependencies } = createRoom();

    await call("sketch", { drawings: ["a plug"] });

    expect(list()).toEqual([]);
    expect(dependencies.drawingStore.getDrawings()).toHaveLength(1);
  });

  test("turns a moved drawing to where the user now stands", async () => {
    const { call, list } = createRoom();

    await call("sketch", { drawings: ["a plug"], at: AT });
    await call("room", { action: "move", name: "a plug", at: { x: 800, y: 700 } });

    expect(list()[0]?.anchor.panel).toBeDefined();
  });
});
