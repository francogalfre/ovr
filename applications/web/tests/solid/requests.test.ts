import { describe, expect, test } from "bun:test";

import type { ToolDependencies } from "@/tools/schema";
import { answerToolCall } from "@/tools/dispatch";

import { createSceneBoard, startShow } from "@tests/solid/building";
import { BOX_PIECE, createToolCall } from "@tests/tools/fakes";

const FOUR_THINGS = [{ name: "a drill" }, { name: "a lamp" }, { name: "a saw" }, { name: "a jar" }];

describe("scene requests", () => {
  test("asks for two scenes at a time", async () => {
    const scenes = createSceneBoard();
    const { show } = startShow({ findScene: scenes.findScene });

    void show(FOUR_THINGS);
    await Bun.sleep(1);
    expect(scenes.names).toEqual(["a drill", "a lamp"]);

    scenes.build("a lamp");
    await Bun.sleep(1);
    expect(scenes.names).toEqual(["a drill", "a lamp", "a saw"]);
  });

  test("stops asking and sketches nothing after a rate limit", async () => {
    const scenes = createSceneBoard();
    const { harness, show } = startShow({ findScene: scenes.findScene });
    const output = show(FOUR_THINGS);

    await Bun.sleep(1);
    scenes.fail("a drill", "Gemini rate limit reached (rate_limited, status 429)");
    await Bun.sleep(1);
    scenes.build("a lamp");

    expect(await output).toMatchObject({
      shown: ["a lamp"],
      sketched: [],
      missing: ["a drill", "a saw", "a jar"],
      reason: "rate limit reached",
    });
    expect(scenes.names).toEqual(["a drill", "a lamp"]);
    expect(harness.sketchRequests).toHaveLength(0);
  });

  const endings: [string, (state: { isOver: boolean }) => Partial<ToolDependencies>][] = [
    ["the session ends", (state) => ({ isCurrentSession: () => !state.isOver })],
    ["the camera is switched", (state) => ({ isSameCamera: () => !state.isOver })],
    ["the screen is cleared", () => ({})],
  ];

  test.each(endings)("asks for nothing more once %s", async (_, buildOverrides) => {
    const state = { isOver: false };
    const scenes = createSceneBoard();
    const { harness, show } = startShow({
      findScene: scenes.findScene,
      ...buildOverrides(state),
    });

    void show(FOUR_THINGS);
    await Bun.sleep(1);
    state.isOver = true;

    if (Object.keys(buildOverrides(state)).length === 0) {
      await answerToolCall(createToolCall("clear", {}), harness.dependencies);
    }

    scenes.fail("a drill", "no");
    scenes.build("a lamp");
    await Bun.sleep(5);

    expect(scenes.names).toEqual(["a drill", "a lamp"]);
    expect(harness.sketchRequests).toHaveLength(0);
  });

  test("sends the camera picture with the first thing shown only", async () => {
    const images = new Map<string, string | null>();
    const { show } = startShow({
      captureReference: () => ({
        width: 8,
        height: 8,
        pixels: Uint8Array.from({ length: 64 }, (_, index) => (index % 2 ? 200 : 40)),
      }),
      findScene: async ({ name, image }) => {
        images.set(name, image);

        return [BOX_PIECE];
      },
    });

    await show([
      { name: "a mug", fromCamera: true },
      { name: "a drill", fromCamera: true },
    ]);

    expect(images.get("a mug")).toBeString();
    expect(images.get("a drill")).toBeNull();
  });
});
