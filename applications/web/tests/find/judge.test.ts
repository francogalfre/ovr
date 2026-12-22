import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";
import type { PointFound } from "@ovr/contracts/point/schema";

import { placeSighting } from "@/find/place";
import type { SearchView } from "@/find/schema";
import { answerToolCall } from "@/tools/dispatch";

import {
  createFindHarness,
  createFlatScene,
  createPlainSpotScene,
  createScene,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  seen,
} from "@tests/find/fakes";
import { createToolCall } from "@tests/tools/fakes";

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

async function interruptWith(name: string) {
  const harness = createFindHarness();
  harness.world.answer = async () => {
    await answerToolCall(createToolCall(name, {}), harness.dependencies);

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
  ])("end the search on %s", async (name) => {
    const output = await interruptWith(name);

    expect(output).toMatchObject({ search: "stopped" });
  });

  test.each(["check_step", "erase"])("leave the search running on %s", async (name) => {
    const output = await interruptWith(name);

    expect(output).toMatchObject({ search: "found" });
  });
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
