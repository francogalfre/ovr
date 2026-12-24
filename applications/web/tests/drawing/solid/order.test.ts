import { describe, expect, test } from "bun:test";

import type { PointResponse } from "@ovr/contracts/point/schema";
import { pointFound } from "@ovr/drawing/tests/overlay/harness";

import { createSceneBoard, startShow } from "@tests/drawing/solid/building";

describe("older and newer pictures", () => {
  test("opens the signs on screen before looking for targets", async () => {
    const { show, listTargets } = startShow({
      findPoints: () => Promise.withResolvers<PointResponse>().promise,
    });

    void show([{ name: "a drill" }, { name: "a lamp", target: "desk" }]);

    expect(listTargets()).toEqual(["a drill"]);
  });

  test("keeps a newer picture when an older call places its objects late", async () => {
    const points = Promise.withResolvers<PointResponse>();
    const { show, listTargets } = startShow({ findPoints: () => points.promise });
    const older = show([{ name: "a lamp", target: "desk" }]);

    await Bun.sleep(1);
    await show([{ name: "a drill" }]);
    points.resolve({ found: [] });

    expect(await older).toHaveProperty("error");
    expect(listTargets()).toEqual(["a drill"]);
  });

  test("keeps a newer object on a target when an older one finishes after it", async () => {
    const scenes = createSceneBoard();
    const { show, listTargets } = startShow({
      findScene: scenes.findScene,
      findPoints: async () => ({ found: [pointFound("desk", 500, 500)] }),
    });
    const older = show([{ name: "a lamp", target: "desk" }]);

    await Bun.sleep(5);

    const newer = show([{ name: "a drill", target: "desk" }]);

    await Bun.sleep(5);
    scenes.build("a drill");
    await newer;
    scenes.build("a lamp");

    expect(await older).toHaveProperty("error");
    expect(listTargets()).toEqual(["desk"]);
  });
});
