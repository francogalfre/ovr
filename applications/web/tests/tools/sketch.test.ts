import { describe, expect, test } from "bun:test";

import { answerSketchToolCall } from "@/tools/sketch";

import { createToolCall, createToolHarness } from "@tests/tools/fakes";

describe("answerSketchToolCall", () => {
  test("adds one figure drawing that stays until cleared", async () => {
    const harness = createToolHarness();

    const output = await answerSketchToolCall(
      createToolCall("sketch", { subject: "half an onion" }),
      harness.dependencies,
    );
    const [entry] = harness.drawingStore.getDrawings();

    expect(output).toEqual({ drawn: ["call-1-sketch"], missing: [] });
    expect(harness.sketchRequests).toMatchObject([{ subject: "half an onion" }]);
    expect(entry?.drawing.kind).toBe("figure");
    expect(entry?.expiresAtInMilliseconds).toBeNull();
  });

  test("rejects a missing subject without calling the lookup", async () => {
    const harness = createToolHarness();

    const output = await answerSketchToolCall(
      createToolCall("sketch", { placement: "left" }),
      harness.dependencies,
    );

    expect(output).toEqual({ error: expect.stringContaining("Sketch arguments are invalid") });
    expect(harness.sketchRequests).toEqual([]);
  });

  test("answers with an error when the lookup fails", async () => {
    const harness = createToolHarness({
      findSketch: async () => {
        throw new Error("Sketch answer is malformed");
      },
    });

    const output = await answerSketchToolCall(
      createToolCall("sketch", { subject: "a cat" }),
      harness.dependencies,
    );

    expect(output).toEqual({ error: "Could not draw the sketch. Tell the user or try once more." });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });
});
