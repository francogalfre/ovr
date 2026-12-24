import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";
import type { PointFound } from "@ovr/contracts/point/schema";
import { placeSighting } from "@ovr/copilot/find/place";
import type { SearchView } from "@ovr/copilot/find/schema";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import {
  createFindHarness,
  createFlatScene,
  createPlainSpotScene,
  createScene,
  createScrewRowScene,
  createTiledScene,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  seen,
} from "@ovr/copilot/tests/find/fakes";
import { createToolCall } from "@ovr/copilot/tests/tools/fakes";

const VIEW: SearchView = {
  readViewport: () => ({
    videoSize: { width: FRAME_WIDTH, height: FRAME_HEIGHT },
    displaySize: { width: FRAME_WIDTH, height: FRAME_HEIGHT },
  }),
  isMirrored: false,
};

const CENTER = { x: 500, y: 500 };

describe("placing a plain object", () => {
  test.each([8, 21, 40])("moves the ring with a pan of %i pixels", (pan) => {
    const placement = placeSighting(
      CENTER,
      createPlainSpotScene(),
      createPlainSpotScene(pan),
      VIEW,
    );

    expect(placement.kind).toBe("visible");
    const x = placement.kind === "visible" ? placement.point.x : 0;
    expect(Math.abs((x / 1000) * FRAME_WIDTH - (320 - pan))).toBeLessThanOrEqual(2);
  });

  test("does not mark where the object no longer is", () => {
    const placement = placeSighting(CENTER, createPlainSpotScene(), createScene(), VIEW);

    expect(placement).toEqual({ kind: "unverified" });
  });

  test("does not mark on a wall with no texture anywhere", () => {
    const placement = placeSighting(CENTER, createFlatScene(128), createFlatScene(128), VIEW);

    expect(placement).toEqual({ kind: "unverified" });
  });
});

describe("placing one of many alike", () => {
  test.each([0, 20, 40])("keeps the ring on the same screw after %i pixels", (pan) => {
    const current = createScrewRowScene(pan);

    const placement = placeSighting(CENTER, createScrewRowScene(), current, VIEW);

    const x = placement.kind === "visible" ? placement.point.x : 0;
    expect(Math.abs((x / 1000) * FRAME_WIDTH - (320 - pan))).toBeLessThanOrEqual(2);
  });

  test("does not guess which screw it was on a flat surface", () => {
    const sent = createScrewRowScene(0, true);

    const placement = placeSighting(CENTER, sent, createScrewRowScene(20, true), VIEW);

    expect(placement).toEqual({ kind: "unverified" });
  });

  test("does not mark when the whole view repeats", () => {
    const placement = placeSighting(CENTER, createTiledScene(), createTiledScene(20), VIEW);

    expect(placement).toEqual({ kind: "unverified" });
  });
});

describe("arguments", () => {
  test.each([
    [{ things: "keys" }, ["keys"]],
    [{ things: ["keys", "wallet"] }, ["keys", "wallet"]],
  ])("accepts %j", async (argumentsObject: JsonObject, names) => {
    const harness = createFindHarness();
    harness.world.answer = async () => names.map((name) => seen(name));

    const output = await harness.call(argumentsObject);

    expect(output).toMatchObject({ search: "found", found: names });
  });

  test("refuses more than three things", async () => {
    const harness = createFindHarness();

    const output = await harness.call({ things: ["a", "b", "c", "d"] });

    expect(output).toHaveProperty("error");
  });
});

const VALID_ARGUMENTS = {
  overlay: { items: [{ kind: "ring", target: "cup" }] },
  sketch: { drawings: [{ subject: "cat" }] },
  diagram: {
    nodes: [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
    ],
  },
  object: { objects: [{ name: "cube" }] },
  start_task: { title: "Tea", steps: [{ say: "Boil" }, { say: "Pour" }] },
  next_step: {},
  read_photo: {},
  clear: {},
  check_step: {},
  erase: {},
} satisfies Record<string, JsonObject>;

async function interruptWith(name: keyof typeof VALID_ARGUMENTS, argumentsObject?: JsonObject) {
  const harness = createFindHarness();
  let isInterrupted = false;
  harness.world.answer = async () => {
    if (!isInterrupted) {
      isInterrupted = true;
      await answerToolCall(
        createToolCall(name, argumentsObject ?? VALID_ARGUMENTS[name]),
        harness.dependencies,
      );
    }

    return [seen("keys")];
  };

  return harness.find();
}

describe("newer requests", () => {
  test.each([
    "overlay",
    "sketch",
    "diagram",
    "object",
    "start_task",
    "next_step",
    "read_photo",
    "clear",
  ] as const)("end the search on %s", async (name) => {
    const output = await interruptWith(name);

    expect(output).toMatchObject({ search: "stopped" });
  });

  test.each(["check_step", "erase"] as const)("leave the search running on %s", async (name) => {
    const output = await interruptWith(name);

    expect(output).toMatchObject({ search: "found" });
  });

  test.each(["overlay", "sketch", "diagram", "object", "start_task", "next_step"] as const)(
    "leave the search running on invalid %s arguments",
    async (name) => {
      const output = await interruptWith(name, { items: 5, drawings: 5, objects: 5, go: "fly" });

      expect(output).toMatchObject({ search: "found" });
    },
  );
});

describe("judging the answers", () => {
  test("replaces the earlier ring of the same thing", async () => {
    const harness = createFindHarness();
    harness.world.answer = async () => [seen("keys")];
    await harness.find();
    harness.world.now += 2000;
    harness.world.answer = async () => [seen("keys (red)")];

    await harness.call({ things: [{ name: "keys", description: "red" }] });

    expect(harness.drawingStore.getDrawings().map((entry) => entry.drawing.target)).toEqual([
      "keys (red)",
      "keys (red)",
    ]);
  });

  test("rings the most confident of two points with one name", async () => {
    const harness = createFindHarness();
    harness.world.answer = async () => [
      { label: "keys", point: [500, 700], confidence: 0.75 },
      { label: "keys", point: [500, 500], confidence: 0.95 },
    ];

    await harness.find();

    const [ring] = harness.drawingStore.getDrawings();
    expect(ring?.drawing).toMatchObject({ center: { x: expect.closeTo(500, -1) } });
  });

  test("reports the camera when there is no reference frame", async () => {
    const harness = createFindHarness({ captureReference: () => null });

    const output = await harness.find();

    expect(output).toMatchObject({ reason: "the camera is not ready" });
  });

  test("holds a blurred first frame for at most the hold time", async () => {
    const harness = createFindHarness();
    const blurred = createScene();
    blurred.pixels.set(blurred.pixels.map((level) => 100 + (level - 100) / 10));
    harness.world.frame = () => blurred;

    await harness.find();

    expect(harness.world.sentAt[0]).toBe(1600);
  });

  test("describes the most confident of the doubtful sightings", async () => {
    const harness = createFindHarness();
    harness.world.answer = async () => [
      { label: "keys", point: [500, 500], confidence: 0.3 },
      { label: "wallet", point: [500, 500], confidence: 0.6 },
    ];

    const output = await harness.call({ things: ["keys", "wallet"] });

    expect(output).toMatchObject({ search: "unsure", looksLike: "wallet" });
  });

  test("keeps looking for the other things after one doubtful sighting", async () => {
    const harness = createFindHarness();
    let found: PointFound[] = [seen("keys", 0.4)];
    harness.world.frame = () => createScene(harness.world.now < 3000 ? 0 : 200);
    harness.world.answer = async () => {
      const current = found;
      found = [seen("wallet")];

      return current;
    };

    const output = await harness.call({ things: ["keys", "wallet"] });

    expect(output).toMatchObject({ search: "found", found: ["wallet"] });
  });

  test("ignores an answer that arrives at the deadline", async () => {
    const harness = createFindHarness();
    const late = Promise.withResolvers<PointFound[]>();
    harness.world.answer = () => late.promise;
    harness.world.onTick = () => {
      if (harness.world.now >= 10_000) {
        late.resolve([seen("keys")]);
      }
    };

    const output = await harness.find();

    expect(output).toMatchObject({ search: "not found yet" });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("stops asking to hold still after three calls that cannot mark", async () => {
    const harness = createFindHarness();
    harness.world.frame = () => createTiledScene();
    harness.world.answer = async () => [seen("keys")];

    const outputs = [await harness.find(), await harness.find(), await harness.find()];

    const giveUp = { advice: expect.stringMatching("Stop calling find") };
    expect(outputs[1]).not.toMatchObject({ advice: expect.stringMatching("Stop calling find") });
    expect(outputs[2]).toMatchObject(giveUp);
  });

  test("tells which side of the screen to move toward", async () => {
    const harness = createFindHarness();
    let offset = 0;
    harness.world.frame = () => createScene(offset);
    harness.world.answer = async () => {
      offset = 416;

      return [seen("keys")];
    };

    const output = await harness.find();

    expect(output).toMatchObject({
      advice: expect.stringMatching("toward the left of the screen"),
    });
  });
});
