import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";

import { listRoomObjects } from "@/room/register";
import type { RoomStore } from "@/room/schema/state";
import { answerToolCall } from "@/tools/dispatch";

import { createReadyRoom } from "@tests/room/fakes";
import { createToolCall, createToolHarness } from "@tests/tools/fakes";

const CUBE: JsonObject = { objects: [{ name: "a cube", emoji: "🍅", centimeters: 12 }] };

function createRoom(room: RoomStore = createReadyRoom()) {
  const { dependencies } = createToolHarness({ room });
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

    expect(placed?.anchor.spot[1]).toBeCloseTo(0);
    expect(placed?.anchor.widthInUnits).toBeGreaterThan(0);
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

    expect(list().map((entry) => entry.id)).toEqual(["second-room-1"]);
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
  test("says how to turn room mode on", async () => {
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

  test("removes an object by name", async () => {
    const { call, list } = createRoom();

    await call("object", CUBE);

    expect(await call("room", { action: "remove", name: "Cube" })).toHaveProperty("error");
    expect(await call("room", { action: "remove", name: "a cube" })).toEqual({
      removed: ["a cube"],
    });
    expect(list()).toEqual([]);
  });
});

describe("room store", () => {
  test("has no view while off or lost", () => {
    const room = createReadyRoom();

    room.reportStatus("lost");
    expect(room.readView()).toBeNull();

    room.turnOff("denied");
    expect(room.getState()).toEqual({ isOn: false, status: "off", failure: "denied" });
  });
});
