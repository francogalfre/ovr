import { describe, expect, test } from "bun:test";

import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import {
  createFindHarness,
  createFlatScene,
  createScene,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  seen,
} from "@ovr/copilot/tests/find/fakes";
import { createToolCall } from "@ovr/copilot/tests/tools/fakes";

function panEveryTick(world: ReturnType<typeof createFindHarness>["world"]): void {
  let offset = 0;

  world.onTick = () => {
    offset += 40;
  };
  world.frame = () => createScene(offset);
}

describe("find tool", () => {
  test("marks the thing on the first frame with a ring and its name", async () => {
    const harness = createFindHarness();
    harness.world.answer = async () => [seen("keys (red keychain)")];

    const output = await harness.call({
      things: [{ name: "keys", description: "red keychain" }],
    });

    expect(output).toMatchObject({ search: "found", found: ["keys"] });
    expect(harness.world.sentAt).toEqual([0]);
    expect(harness.drawingStore.getDrawings().map((entry) => entry.drawing)).toMatchObject([
      { kind: "ring", center: { x: 500, y: 500 }, target: "keys (red keychain)" },
      { kind: "label", text: "keys" },
    ]);
    expect(harness.drawingStore.takeReference("find-call-1-1")).not.toBeNull();
  });

  test("gives a second thing its own ink, name included", async () => {
    const harness = createFindHarness();
    harness.world.answer = async () => [seen("wallet"), seen("keys")];

    await harness.call({ things: ["wallet", "keys"] });

    const inks = harness.drawingStore.getDrawings().map((entry) => entry.drawing.color);
    expect(inks).toEqual([undefined, undefined, "yellow", "yellow"]);
  });

  test("finds it after the view changes", async () => {
    const harness = createFindHarness();
    harness.world.frame = () => createScene(harness.world.now < 3000 ? 0 : 200);
    harness.world.answer = async () => (harness.world.now < 3000 ? [] : [seen("keys")]);

    const output = await harness.find();

    expect(output).toMatchObject({ search: "found" });
    expect(harness.world.sentAt).toEqual([0, 3000]);
  });

  test("does not repeat a still view within five seconds", async () => {
    const harness = createFindHarness();

    const output = await harness.find();

    expect(output).toMatchObject({ search: "not found yet" });
    expect(harness.world.sentAt).toEqual([0, 5000]);
  });

  test("keeps the request cap and the minimum gap", async () => {
    const harness = createFindHarness();
    panEveryTick(harness.world);

    await harness.find();

    expect(harness.world.sentAt).toEqual([0, 1200, 2400, 3600, 4800, 6000]);
    expect(harness.world.now).toBeLessThanOrEqual(10_000);
  });

  test("answers at the time limit when a request never returns", async () => {
    const harness = createFindHarness();
    harness.world.answer = () => new Promise(() => {});

    const output = await harness.find();

    expect(output).toMatchObject({ search: "not found yet" });
    expect(harness.world.now).toBe(10_000);
    expect(harness.world.sentAt).toEqual([0]);
  });

  test("says to ask the user after three calls for the same thing", async () => {
    const harness = createFindHarness();
    const advices = [
      await harness.find(),
      await harness.find(),
      await harness.find(),
      await harness.find(),
    ];

    const askUser = { advice: "Stop searching. Ask the user where it might be." };
    expect(advices[1]).not.toMatchObject(askUser);
    expect(advices[2]).toMatchObject(askUser);
    expect(advices[3]).not.toMatchObject(askUser);
  });

  test("does not claim a doubtful sighting", async () => {
    const harness = createFindHarness();
    harness.world.answer = async () => [seen("keys", 0.4)];

    const output = await harness.find();

    expect(output).toMatchObject({ search: "unsure", looksLike: "keys" });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test.each([
    ["Gemini rate limit reached (rate_limited, status 429)", "rate limit reached"],
    ["Gemini rejected the API key (invalid_api_key, status 400)", "the key was rejected"],
  ])("ends at once on %s", async (message, reason) => {
    const harness = createFindHarness();
    harness.world.answer = () => Promise.reject(new Error(message));

    const output = await harness.find();

    expect(output).toMatchObject({ search: "failed", reason });
    expect(harness.world.sentAt).toEqual([0]);
  });

  test.each([
    [2, "the picture is too dark"],
    [128, "the picture is blank"],
  ])("sends nothing for a frame at gray level %i", async (level, reason) => {
    const harness = createFindHarness();
    harness.world.frame = () => createFlatScene(level);

    const output = await harness.find();

    expect(output).toMatchObject({ search: "not found yet", reason });
    expect(harness.world.sentAt).toEqual([]);
  });

  test("waits for a sharper frame after a blurred one", async () => {
    const harness = createFindHarness();
    const soft = createScene(400);
    soft.pixels.set(soft.pixels.map((level) => 100 + (level - 100) / 4));
    harness.world.frame = () => (harness.world.now < 1400 ? createScene() : soft);

    await harness.find();

    expect(harness.world.sentAt).toEqual([0, 3000]);
  });

  test("puts the ring where the object is now", async () => {
    const harness = createFindHarness();
    let offset = 0;
    harness.world.frame = () => createScene(offset);
    harness.world.answer = async () => {
      offset = 64;

      return [seen("keys")];
    };

    await harness.find();

    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({
      center: { x: 500 - (64 / FRAME_WIDTH) * 1000, y: 500 },
    });
  });

  test("says which way the object left and draws nothing", async () => {
    const harness = createFindHarness();
    let offset = 0;
    harness.world.frame = () => createScene(offset);
    harness.world.answer = async () => {
      offset = 416;

      return [seen("keys")];
    };

    const output = await harness.find();

    expect(output).toMatchObject({ search: "seen", where: expect.stringContaining("left") });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("draws nothing on a part of the frame the screen crops", async () => {
    const harness = createFindHarness({
      readViewport: () => ({
        videoSize: { width: FRAME_WIDTH, height: FRAME_HEIGHT },
        displaySize: { width: 160, height: FRAME_HEIGHT },
      }),
    });
    harness.world.answer = async () => [{ label: "keys", point: [500, 900], confidence: 0.9 }];

    const output = await harness.find();

    expect(output).toMatchObject({ search: "seen", where: expect.stringContaining("right") });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("says it was seen when the new view cannot be compared, and draws nothing", async () => {
    const harness = createFindHarness();
    let offset = 0;
    harness.world.frame = () => createScene(offset);
    harness.world.answer = async () => {
      offset += 5000;

      return [seen("keys")];
    };

    const output = await harness.find();

    expect(output).toMatchObject({ search: "seen", seen: "keys" });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });
});

function createEndingHarness() {
  const flags = { isSession: true, isCamera: true, isLive: true, isHidden: false, source: 0 };
  const sources = [new Blob(), new Blob()];
  const harness = createFindHarness({
    isCurrentSession: () => flags.isSession,
    isSameCamera: () => flags.isCamera,
    isCameraLive: () => flags.isLive,
    isPageHidden: () => flags.isHidden,
    readCameraSource: () => sources[flags.source] ?? null,
  });

  return { harness, flags };
}

describe("ending a search", () => {
  type Harness = ReturnType<typeof createFindHarness>;

  test.each([
    ["the session ends", { isSession: false }],
    ["the camera changes", { isCamera: false }],
    ["the camera goes off or freezes", { isLive: false }],
    ["the page is hidden", { isHidden: true }],
    ["the video source changes", { source: 1 }],
  ])("stops while a request is out when %s", async (_name, change) => {
    const { harness, flags } = createEndingHarness();
    const pending = Promise.withResolvers<[]>();
    harness.world.answer = () => pending.promise;
    harness.world.onTick = () => Object.assign(flags, change);

    const output = await harness.find();

    expect(output).toMatchObject({ search: "stopped" });
    expect(harness.world.now).toBe(200);
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test.each([
    [
      "clear runs",
      (harness: Harness) => answerToolCall(createToolCall("clear", {}), harness.dependencies),
    ],
    ["a newer find starts", (harness: Harness) => harness.dependencies.searchStore.begin()],
  ])("draws nothing when %s before the answer", async (_name, interrupt) => {
    const harness = createFindHarness();
    harness.world.answer = async () => {
      await interrupt(harness);

      return [seen("keys")];
    };

    const output = await harness.find();

    expect(output).toMatchObject({ search: "stopped" });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("refuses arguments without things", async () => {
    const harness = createFindHarness();

    const output = await harness.call({ things: [] });

    expect(output).toHaveProperty("error");
  });
});
