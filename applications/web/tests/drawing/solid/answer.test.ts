import { describe, expect, test } from "bun:test";

import { removeSolidDrawings } from "@ovr/drawing/solid/sync";

import { createSceneBoard, startShow } from "@tests/drawing/solid/building";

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

  test("does not repeat an earlier failed name in a second notice", async () => {
    const scenes = createSceneBoard();
    const { notices, show, answerNow } = startShow({
      findScene: scenes.findScene,
      findSketch: async () => {
        throw new Error("no drawing");
      },
    });
    const output = show([
      { name: "a drill", label: "Taladro" },
      { name: "a lamp", label: "Lámpara" },
    ]);

    await Bun.sleep(1);
    answerNow();
    await output;
    scenes.fail("a drill", "Scene answer is malformed");
    await Bun.sleep(1);
    scenes.fail("a lamp", "Scene answer is malformed");
    await Bun.sleep(1);

    expect(notices).toEqual([
      "No pude mostrar: Taladro. Pedímelo de nuevo.",
      "No pude mostrar: Lámpara. Pedímelo de nuevo.",
    ]);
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

  test("finds a shown thing again even when it was not the first shown", async () => {
    const scenes = createSceneBoard();
    const { harness, show, answerNow } = startShow({ findScene: scenes.findScene });

    void show([
      { name: "a drill", fromCamera: true },
      { name: "a lamp", fromCamera: true },
    ]);
    await Bun.sleep(1);
    answerNow();

    const output = await show([
      { name: "a drill", fromCamera: true },
      { name: "a lamp", fromCamera: true },
    ]);

    expect(output).toMatchObject({ building: ["a drill", "a lamp"] });
    expect(harness.drawingStore.getDrawings().map((entry) => entry.drawing.id)).toEqual([
      "call-1-object-1",
      "call-1-object-2",
    ]);
    expect(scenes.names.toSorted()).toEqual(["a drill", "a lamp"]);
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
