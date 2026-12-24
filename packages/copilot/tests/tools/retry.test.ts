import { describe, expect, test } from "bun:test";

import type { OverlayPointLookup } from "@ovr/drawing/overlay/schema";
import { pointFound } from "@ovr/drawing/tests/overlay/harness";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

const BOWL = { found: [pointFound("the bowl", 500, 500, [400, 400, 600, 600])] };

const START = createToolCall("start_task", {
  title: "Ensalada",
  steps: [
    { say: "Traé el bol", draw: [{ name: "the bowl" }] },
    { say: "Cortá la banana", draw: [{ name: "banana", emoji: "🍌" }] },
    { say: "Mezclá todo" },
  ],
});

function createSlowLookup() {
  const pending: PromiseWithResolvers<typeof BOWL>[] = [];
  const findPoints: OverlayPointLookup = () => {
    const request = Promise.withResolvers<typeof BOWL>();
    pending.push(request);

    return request.promise;
  };

  return { pending, findPoints };
}

describe("task tools under retries", () => {
  test("a second next with the same from does not skip a step", async () => {
    const { dependencies } = createToolHarness();
    await answerToolCall(START, dependencies);
    const move = createToolCall("next_step", { from: 1 });

    await answerToolCall(move, dependencies);
    const retry = await answerToolCall(move, dependencies);

    expect(retry).toMatchObject({ error: expect.any(String), step: 2, say: "Cortá la banana" });
    expect(dependencies.taskStore.getMachine()?.stepIndex).toBe(1);
  });

  test("a draw replaced by a repeat never adds its marks", async () => {
    const lookup = createSlowLookup();
    const harness = createToolHarness({
      findPoints: lookup.findPoints,
      drawingDeadlineInMilliseconds: 0,
    });
    await answerToolCall(START, harness.dependencies);
    await answerToolCall(createToolCall("next_step", { go: "repeat" }), harness.dependencies);

    lookup.pending[0]?.resolve(BOWL);
    await Bun.sleep(0);

    expect(harness.drawingStore.getDrawings()).toEqual([]);
    lookup.pending[1]?.resolve(BOWL);
    await Bun.sleep(0);
    expect(harness.drawingStore.getDrawings()).toHaveLength(1);
  });

  test("a late failure has already warned that the mark may not appear", async () => {
    const lookup = createSlowLookup();
    const harness = createToolHarness({
      findPoints: lookup.findPoints,
      drawingDeadlineInMilliseconds: 0,
    });

    const output = await answerToolCall(START, harness.dependencies);
    lookup.pending[0]?.reject(new Error("timeout"));
    await Bun.sleep(0);

    expect(output).toMatchObject({ drawing: expect.stringContaining("go repeat") });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("step pictures keep the drawings the user asked for", async () => {
    const harness = createToolHarness();
    const sketch = createToolCall("sketch", { drawings: [{ subject: "a cat" }] });
    await answerToolCall(sketch, harness.dependencies);
    await answerToolCall(START, harness.dependencies);

    await answerToolCall(createToolCall("next_step", { from: 1 }), harness.dependencies);
    const targets = harness.drawingStore.getDrawings().map(({ drawing }) => drawing.target);

    expect(targets).toEqual(["a cat", "banana"]);
  });
});
