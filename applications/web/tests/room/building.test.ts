import { beforeAll, describe, expect, test } from "bun:test";

import { removeSolidDrawings, startSolidSync } from "@ovr/drawing/solid/sync";
import { PENDING_STROKES } from "@ovr/drawing/solid/signs";
import { pointFound } from "@ovr/drawing/tests/overlay/harness";
import { BOX_PIECE } from "@ovr/drawing/tests/solid/fakes";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { dropCameraDrawings } from "@ovr/copilot/session/drop";
import { createToolCall } from "@ovr/copilot/tests/tools/fakes";

import { listRoomPlacements } from "@/room/placements";
import { listRoomObjects } from "@/room/register";
import { createReadyRoom } from "@tests/room/fakes";
import { loadRoomModules } from "@tests/room/modules";
import { createSceneBoard, startShow } from "@tests/drawing/solid/building";

const FRAME = {
  width: 8,
  height: 8,
  pixels: Uint8Array.from({ length: 64 }, (_, index) => (index % 2 ? 200 : 40)),
};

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
  test("moves a building object to the screen when the room turns off", async () => {
    const scenes = createSceneBoard();
    const camera = { isSame: true };
    const { room, show: setup } = startRoomShow({
      findScene: scenes.findScene,
      isSameCamera: () => camera.isSame,
    });
    const { harness, show } = setup;
    const shown: string[][] = [];
    const sync = startSolidSync({
      drawingStore: harness.dependencies.drawingStore,
      solidStore: harness.dependencies.solidStore,
      readCanvasSize: () => ({ width: 390, height: 844 }),
      readVideoSize: () => ({ width: 720, height: 960 }),
      isMirrored: false,
      createStage: async () => ({
        show: (placements) => {
          shown.push(placements.map((placement) => String(placement.id)));
        },
        dispose: () => {},
      }),
      reportFailure: () => {},
      readTimeInMilliseconds: () => 0,
    });
    const output = show([{ name: "a teapot", centimeters: 20 }]);

    await Bun.sleep(1);
    room.turnOff();
    camera.isSame = false;
    dropCameraDrawings(harness.dependencies.drawingStore);
    scenes.build("a teapot");
    await Bun.sleep(1);

    expect(await output).not.toHaveProperty("inRoom");
    expect(roomObjects(harness)).toEqual([]);
    expect(harness.dependencies.solidStore.findSolid("call-1-object-1")?.anchor.kind).toBe(
      "figure",
    );
    expect(harness.dependencies.drawingStore.getDrawings()[0]?.drawing.kind).toBe("figure");
    expect(shown.at(-1)).toEqual(["call-1-object-1"]);
    sync.stop();
  });

  test("puts a failed room object on screen as a sketch", async () => {
    const scenes = createSceneBoard();
    const { show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { harness, show, answerNow } = setup;
    const output = show([{ name: "a teapot" }]);

    await Bun.sleep(1);
    answerNow();
    await output;
    scenes.fail("a teapot", "Scene answer is malformed");
    await Bun.sleep(1);

    expect(roomObjects(harness)).toEqual([]);
    const drawing = harness.dependencies.drawingStore.getDrawings()[0]?.drawing;
    const figure = drawing?.kind === "figure" ? drawing.figures[0] : undefined;

    expect(figure?.kind).toBe("sketch");

    if (figure?.kind === "sketch") {
      expect(figure.strokes).not.toEqual(PENDING_STROKES);
    }
  });

  test("sends the camera picture with fromCamera in room mode", async () => {
    const images: (string | null)[] = [];
    const { show: setup } = startRoomShow({
      captureReference: () => FRAME,
      findScene: async ({ image }) => {
        images.push(image);

        return [BOX_PIECE];
      },
    });
    const { harness, show } = setup;

    await show([{ name: "a teapot", fromCamera: true }]);

    expect(images).toHaveLength(1);
    expect(images[0]).toBeString();
    expect(roomObjects(harness)).toHaveLength(1);
  });

  test("does not ask twice for a thing while it is being built", async () => {
    const scenes = createSceneBoard();
    const { show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { show, answerNow } = setup;
    const first = show([{ name: "a teapot" }]);

    await Bun.sleep(1);
    const second = show([{ name: "a teapot" }]);

    answerNow();
    expect(await first).toMatchObject({ buildingInRoom: ["a teapot"] });
    expect(await second).toMatchObject({ buildingInRoom: ["a teapot"] });
    expect(scenes.names).toEqual(["a teapot"]);
  });

  test("moves and resizes a thing before it finishes building", async () => {
    const scenes = createSceneBoard();
    const { show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { harness, show, answerNow } = setup;
    const output = show([{ name: "a teapot", centimeters: 20 }]);

    await Bun.sleep(1);
    const before = roomObjects(harness)[0]?.anchor;

    expect(
      await answerToolCall(
        createToolCall("room", { action: "move", name: "a teapot", at: { x: 800, y: 700 } }),
        harness.dependencies,
      ),
    ).toEqual({ moved: "a teapot" });
    const moved = roomObjects(harness)[0]?.anchor;

    expect(moved?.spot).not.toEqual(before?.spot);
    expect(
      await answerToolCall(
        createToolCall("room", { action: "resize", name: "a teapot", factor: 1.5 }),
        harness.dependencies,
      ),
    ).toEqual({ resized: "a teapot", factor: 1.5 });
    expect(roomObjects(harness)[0]?.anchor.widthInUnits).toBeCloseTo(0.3);

    scenes.build("a teapot");
    await Bun.sleep(1);
    answerNow();
    await output;
    const placed = roomObjects(harness)[0];

    expect(placed?.anchor.isBuilding).toBeUndefined();
    expect(placed?.anchor.spot).toEqual(moved?.spot);
    expect(placed?.anchor.widthInUnits).toBeCloseTo(0.3);
  });

  test("removes a thing before it finishes building", async () => {
    const scenes = createSceneBoard();
    const { show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { harness, show, answerNow } = setup;
    const output = show([{ name: "a teapot" }]);

    await Bun.sleep(1);
    expect(
      await answerToolCall(
        createToolCall("room", { action: "remove", name: "a teapot" }),
        harness.dependencies,
      ),
    ).toEqual({ removed: ["a teapot"] });
    expect(roomObjects(harness)).toEqual([]);

    scenes.build("a teapot");
    await Bun.sleep(1);
    answerNow();
    await output;

    expect(roomObjects(harness)).toEqual([]);
    expect(harness.dependencies.drawingStore.getDrawings()).toEqual([]);
  });

  test("keeps a newer object at the same target", async () => {
    const scenes = createSceneBoard();
    const { show: setup } = startRoomShow({
      findScene: scenes.findScene,
      findPoints: async () => ({ found: [pointFound("desk", 500, 500)] }),
    });
    const { harness, show, answerNow } = setup;
    const older = show([{ name: "a lamp", target: "desk" }]);

    await Bun.sleep(5);
    const newer = show([{ name: "a drill", target: "desk" }]);

    await Bun.sleep(5);
    scenes.build("a drill");
    await Bun.sleep(1);
    scenes.build("a lamp");
    await Bun.sleep(1);
    answerNow();

    expect(await older).toHaveProperty("error");
    expect(await newer).toMatchObject({ inRoom: ["a drill"] });
    expect(roomObjects(harness).map(({ anchor }) => anchor.name)).toEqual(["a drill"]);
  });

  test("removes the dots on clear and when the session stops", async () => {
    const scenes = createSceneBoard();
    const { show: setup } = startRoomShow({ findScene: scenes.findScene });
    const { harness, show, answerNow } = setup;
    const first = show([{ name: "a teapot" }]);

    await Bun.sleep(1);
    expect(roomPlacements(harness)).toHaveLength(1);
    await answerToolCall(createToolCall("clear", {}), harness.dependencies);
    expect(roomPlacements(harness)).toEqual([]);
    scenes.build("a teapot");
    await Bun.sleep(1);
    answerNow();
    expect(await first).toHaveProperty("error");

    const second = show([{ name: "a lamp" }]);

    await Bun.sleep(1);
    removeSolidDrawings(harness.dependencies);
    expect(roomPlacements(harness)).toEqual([]);
    scenes.build("a lamp");
    await Bun.sleep(1);
    await second;
    expect(roomObjects(harness)).toEqual([]);
  });
});
