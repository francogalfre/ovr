import { describe, expect, test } from "bun:test";

import { Group } from "three";

import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createToolCall } from "@ovr/copilot/tests/tools/fakes";

import { createToolHarness } from "@tests/session/harness";

const TOMATO = { name: "a tomato", emoji: "🍅" };

function show(objects: object[], overrides: Partial<ToolDependencies>) {
  const harness = createToolHarness(overrides);
  const call = createToolCall("object", JSON.parse(JSON.stringify({ objects })));

  return { harness, output: answerToolCall(call, harness.dependencies) };
}

describe("answerObjectToolCall loading", () => {
  test("sketches a model that fails to load", async () => {
    const { harness, output } = show([TOMATO], {
      buildSolid: async () => {
        throw new Error("fetch for the model responded with 404");
      },
    });

    expect(await output).toMatchObject({
      shown: [],
      sketched: ["a tomato"],
      reason: "fetch for the model responded with 404",
    });
    expect(harness.dependencies.solidStore.listSolidIds()).toEqual([]);
  });

  test("answers at the deadline with a sketch for what is not ready", async () => {
    const { output } = show([TOMATO], {
      buildSolid: () => Promise.withResolvers<Group>().promise,
      objectDeadlineInMilliseconds: 50,
    });

    expect(await output).toMatchObject({ sketched: ["a tomato"], reason: "it took too long" });
  });

  test("looks for the target while the model is still loading", async () => {
    const model = Promise.withResolvers<Group>();
    const events: string[] = [];
    const { output } = show([{ ...TOMATO, target: "board" }], {
      buildSolid: () => model.promise,
      findPoints: async () => {
        events.push("located");
        model.resolve(new Group());

        return { found: [] };
      },
    });

    await output;

    expect(events).toEqual(["located"]);
  });

  test("draws nothing when the screen is cleared while a model loads", async () => {
    const model = Promise.withResolvers<Group>();
    const { harness, output } = show([TOMATO], { buildSolid: () => model.promise });

    await answerToolCall(createToolCall("clear", {}), harness.dependencies);
    model.resolve(new Group());

    expect(await output).toHaveProperty("error");
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("stores no solid when the session ends while a model loads", async () => {
    let isCurrent = true;
    const { harness, output } = show([TOMATO], { isCurrentSession: () => isCurrent });

    isCurrent = false;
    await output;

    expect(harness.dependencies.solidStore.listSolidIds()).toEqual([]);
  });
});
