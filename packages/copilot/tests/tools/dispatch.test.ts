import { describe, expect, test } from "bun:test";

import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

describe("answerToolCall", () => {
  test("answers an unknown tool with an error the model can act on", async () => {
    const { dependencies } = createToolHarness();

    const output = await answerToolCall(createToolCall("erase", {}), dependencies);

    expect(output).toEqual({
      error:
        "Unknown tool. Use start_task, next_step, check_step, read_photo, overlay, find, sketch, diagram, object, hands, room, clear or remember.",
    });
  });

  test("draws shapes without capturing a frame or pointing", async () => {
    const harness = createToolHarness();
    const figures = [{ kind: "circle", center: { x: 500, y: 500 }, radius: 100 }];

    const output = await answerToolCall(
      createToolCall("overlay", { ["shapes"]: figures }),
      harness.dependencies,
    );

    expect(output).toEqual({ drawn: ["call-1-figure-1"], missing: [] });
    expect(harness.capturedWidths).toEqual([]);
    expect(harness.pointRequests).toEqual([]);
  });

  test("tells the model the camera is off when items cannot be located", async () => {
    const harness = createToolHarness({
      capture: async () => {
        throw new Error("The camera is off");
      },
    });

    const output = await answerToolCall(
      createToolCall("overlay", { items: [{ kind: "ring", target: "the screw" }] }),
      harness.dependencies,
    );

    expect(output).toEqual({ error: expect.stringContaining("The camera is off") });
    expect(harness.pointRequests).toEqual([]);
  });

  test("returns an error for malformed overlay arguments", async () => {
    const { dependencies } = createToolHarness();

    const output = await answerToolCall(createToolCall("overlay", {}), dependencies);

    expect(output).toEqual({ error: expect.stringContaining("Overlay arguments are invalid") });
  });

  test("clears every drawing and reports how many there were", async () => {
    const harness = createToolHarness();
    await answerToolCall(
      createToolCall("sketch", { drawings: [{ subject: "an onion" }] }),
      harness.dependencies,
    );

    const output = await answerToolCall(createToolCall("clear", {}), harness.dependencies);

    expect(output).toEqual({ cleared: 1 });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("never throws when a tool fails", async () => {
    const { dependencies, drawingStore } = createToolHarness();
    drawingStore.clearDrawings = () => {
      throw new Error("broken store");
    };

    const output = await answerToolCall(createToolCall("clear", {}), dependencies);

    expect(output).toEqual({ error: "The tool failed. Tell the user or try once more." });
  });
});
