import { describe, expect, test } from "bun:test";

import salad from "@ovr/contracts/guide/examples/salad";
import smiley from "@ovr/contracts/guide/examples/smiley";
import { GuideSchema } from "@ovr/contracts/guide/schema";
import { buildGuideTask } from "@ovr/shared/guide/convert";
import { start } from "@ovr/shared/guide/machine";
import { pointFound } from "@ovr/drawing/tests/overlay/harness";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

const SALAD = {
  title: "Ensalada de frutas",
  steps: [
    { say: "Juntá las frutas", draw: [{ name: "banana", emoji: "🍌" }, { name: "the bowl" }] },
    { say: "Cortá la banana", success: "La banana está en rodajas" },
  ],
};

const START = createToolCall("start_task", SALAD);

function readTargets(harness: ReturnType<typeof createToolHarness>): string[] {
  return harness.drawingStore.getDrawings().map((entry) => entry.drawing.target);
}

async function walkSteps(
  harness: ReturnType<typeof createToolHarness>,
  count: number,
  drawn: string[][] = [],
): Promise<string[][]> {
  if (drawn.length === count) {
    return drawn;
  }

  const go = drawn.length === 0 ? "repeat" : "next";
  const move = { go, from: drawn.length };
  await answerToolCall(createToolCall("next_step", move), harness.dependencies);

  return walkSteps(harness, count, [...drawn, readTargets(harness)]);
}

describe("task tools", () => {
  test("start_task returns the first step and draws every thing of it", async () => {
    const harness = createToolHarness({
      findPoints: async () => ({ found: [pointFound("the bowl", 500, 500, [400, 400, 600, 600])] }),
    });

    const output = await answerToolCall(START, harness.dependencies);

    expect(output).toEqual({ step: 1, of: 2, say: "Juntá las frutas" });
    expect(readTargets(harness).toSorted()).toEqual(["banana", "the bowl"]);
  });

  test("next_step moves on, removes the old drawings and finishes", async () => {
    const harness = createToolHarness();
    await answerToolCall(START, harness.dependencies);

    const second = await answerToolCall(
      createToolCall("next_step", { from: 1 }),
      harness.dependencies,
    );
    const last = await answerToolCall(
      createToolCall("next_step", { from: 2 }),
      harness.dependencies,
    );

    expect(second).toEqual({
      step: 2,
      of: 2,
      say: "Cortá la banana",
      doneWhen: "La banana está en rodajas",
    });
    expect(readTargets(harness)).toEqual([]);
    expect(last).toEqual({ finished: true, title: "Ensalada de frutas" });
  });

  test("back returns to the previous step and stop ends the task", async () => {
    const harness = createToolHarness();
    await answerToolCall(START, harness.dependencies);
    await answerToolCall(createToolCall("next_step", { from: 1 }), harness.dependencies);

    const back = await answerToolCall(
      createToolCall("next_step", { go: "back", from: 2 }),
      harness.dependencies,
    );
    const stopped = await answerToolCall(
      createToolCall("next_step", { go: "stop" }),
      harness.dependencies,
    );

    expect(back).toMatchObject({ step: 1 });
    expect(stopped).toEqual({ stopped: "Ensalada de frutas" });
    expect(harness.dependencies.taskStore.getMachine()).toBeNull();
    expect(readTargets(harness)).toEqual([]);
  });

  test("a drawing failure reports what is missing and keeps the step", async () => {
    const harness = createToolHarness({
      capture: async () => {
        throw new Error("The camera is off");
      },
    });

    const output = await answerToolCall(START, harness.dependencies);

    expect(output).toMatchObject({ step: 1, missing: ["the bowl"] });
  });

  test("returns the step when drawing takes too long", async () => {
    const harness = createToolHarness({
      findPoints: () => new Promise(() => {}),
      drawingDeadlineInMilliseconds: 0,
    });

    const output = await answerToolCall(START, harness.dependencies);

    expect(output).toMatchObject({ step: 1, drawing: expect.stringContaining("may not appear") });
  });

  test("answers next_step without a task and rejects an unknown move", async () => {
    const { dependencies } = createToolHarness();

    const missing = await answerToolCall(createToolCall("next_step", {}), dependencies);
    const invalid = await answerToolCall(createToolCall("next_step", { go: "skip" }), dependencies);

    expect(missing).toEqual({ error: "No task in progress. Call start_task first." });
    expect(invalid).toEqual({ error: "Invalid go. Use next, back, repeat or stop." });
  });

  test("draws every part of each step of the recipe example", async () => {
    const harness = createToolHarness();
    const task = buildGuideTask(GuideSchema.parse(salad));
    harness.dependencies.taskStore.setMachine(start(task));

    const drawn = await walkSteps(harness, task.steps.length);

    expect(drawn).toEqual(task.steps.map((step) => step.draw.map((thing) => thing.name)));
  });

  test("draws the freeform shapes of the smiley example without pointing", async () => {
    const harness = createToolHarness();
    harness.dependencies.taskStore.setMachine(start(buildGuideTask(GuideSchema.parse(smiley))));

    await answerToolCall(createToolCall("next_step", { go: "repeat" }), harness.dependencies);

    expect(harness.drawingStore.getDrawings()).toHaveLength(1);
    expect(harness.pointRequests).toEqual([]);
  });
});
