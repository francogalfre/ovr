import { describe, expect, test } from "bun:test";

import { removeSolidDrawings } from "@/solid/sync";

import { createSceneBoard, startShow } from "@tests/solid/building";

describe("answering before the objects are built", () => {
  test("answers with what is still being built and shows it later", async () => {
    const scenes = createSceneBoard();
    const { harness, show, answerNow } = startShow({ findScene: scenes.findScene });
    const output = show([{ name: "a drill" }, { name: "tomato", emoji: "🍅" }]);

    await Bun.sleep(1);
    answerNow();

    expect(await output).toMatchObject({ shown: ["tomato"], building: ["a drill"] });
    expect(await output).toHaveProperty("note");

    scenes.build("a drill");
    await Bun.sleep(1);
    expect(harness.dependencies.solidStore.listSolidIds()).toHaveLength(2);
  });

  test("tells the user on screen when an object fails afterwards", async () => {
    const scenes = createSceneBoard();
    const { harness, notices, show, answerNow } = startShow({
      findScene: scenes.findScene,
      findSketch: async () => {
        throw new Error("no drawing");
      },
    });
    const output = show([{ name: "a drill", label: "Taladro" }]);

    await Bun.sleep(1);
    answerNow();
    await output;
    scenes.fail("a drill", "Scene answer is malformed");
    await Bun.sleep(1);

    expect(harness.drawingStore.getDrawings()).toEqual([]);
    expect(notices).toEqual(["No pude mostrar: Taladro. Pedímelo de nuevo."]);
  });

  test("shows no notice when the model can still say it", async () => {
    const { notices, show } = startShow({
      findScene: async () => {
        throw new Error("no");
      },
      findSketch: async () => {
        throw new Error("no");
      },
    });

    await show([{ name: "a drill" }]);

    expect(notices).toEqual([]);
  });

  test("does not start the same thing twice", async () => {
    const scenes = createSceneBoard();
    const { show, listTargets, answerNow } = startShow({ findScene: scenes.findScene });

    void show([{ name: "a drill" }]);
    await Bun.sleep(1);
    answerNow();

    expect(await show([{ name: "The drill" }])).toMatchObject({ building: ["The drill"] });
    expect(scenes.names).toEqual(["a drill"]);
    expect(listTargets()).toEqual(["a drill"]);
  });

  test("moves a thing being built into the picture that asks for it again", async () => {
    const scenes = createSceneBoard();
    const { harness, show, listTargets, answerNow } = startShow({ findScene: scenes.findScene });

    void show([{ name: "a drill" }]);
    await Bun.sleep(1);
    answerNow();

    const second = show([{ name: "a drill" }, { name: "a lamp" }]);

    await second;
    expect(scenes.names).toEqual(["a drill", "a lamp"]);
    expect(listTargets()).toEqual(["a drill", "a lamp"]);

    scenes.build("a drill");
    await Bun.sleep(1);
    expect(harness.dependencies.solidStore.listSolidIds()).toEqual(["call-2-object-1"]);
  });

  test("removes the dots when the session goes away", async () => {
    const scenes = createSceneBoard();
    const { harness, show, listTargets } = startShow({ findScene: scenes.findScene });

    void show([{ name: "a drill" }]);
    await Bun.sleep(1);
    removeSolidDrawings(harness.dependencies);

    expect(listTargets()).toEqual([]);
  });
});
