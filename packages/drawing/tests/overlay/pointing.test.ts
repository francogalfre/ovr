import { describe, expect, test } from "bun:test";

import type { JsonObject, LiveToolCall } from "@ovr/contracts/live/contract";
import { OverlayArgumentsSchema } from "@ovr/contracts/overlay/schema";

import { handleOverlayToolCall, answerOverlayToolCall } from "@ovr/drawing/overlay/tool";

import { createHarness, pointFound } from "@ovr/drawing/tests/overlay/harness";

function call(argumentsOfCall: JsonObject): LiveToolCall {
  return { callId: "call-1", name: "overlay", arguments: argumentsOfCall };
}

const FOUND = [
  pointFound("the letter A", 500, 500, [480, 480, 520, 520]),
  pointFound("the hole", 600, 800, [580, 780, 620, 820]),
];

describe("overlay arrows and corners", () => {
  test("draws an arrow with only a target", async () => {
    const harness = createHarness({ found: FOUND });

    await handleOverlayToolCall(
      call({ items: [{ kind: "arrow", target: "the letter A" }] }),
      harness.dependencies,
    );

    expect(harness.pointRequests[0]?.labels).toEqual(["the letter A"]);
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toEqual({
      id: "call-1-arrow-1",
      kind: "arrow",
      style: "normal",
      target: "the letter A",
      to: { x: 500, y: 500 },
      tipBox: { x: 480, y: 480, width: 40, height: 40 },
    });
  });

  test("draws an arrow from the first target to the second", async () => {
    const harness = createHarness({ found: FOUND });

    await handleOverlayToolCall(
      call({ items: [{ kind: "arrow", target: "the letter A", to: "the hole" }] }),
      harness.dependencies,
    );

    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({
      from: { x: 500, y: 500 },
      to: { x: 800, y: 600 },
      toTarget: "the hole",
      tipBox: { x: 780, y: 580, width: 40, height: 40 },
    });
  });

  test("points at the target when both ends name it", async () => {
    const harness = createHarness({ found: FOUND });

    await handleOverlayToolCall(
      call({ items: [{ kind: "arrow", target: "the letter A", to: "The Letter A" }] }),
      harness.dependencies,
    );

    const drawing = harness.drawingStore.getDrawings()[0]?.drawing;

    expect(drawing?.kind === "arrow" && drawing.from).toBeFalsy();
  });

  test.each(["arrow", "box"])("reads an empty end of a %s as no end", async (kind) => {
    const harness = createHarness({ found: FOUND });

    await handleOverlayToolCall(
      call({ items: [{ kind, target: "the letter A", to: "" }] }),
      harness.dependencies,
    );

    expect(harness.pointRequests[0]?.labels).toEqual(["the letter A"]);
    expect(harness.drawingStore.getDrawings()).toHaveLength(1);
  });

  test("names the corners of a box", async () => {
    const harness = createHarness({ found: FOUND });

    await handleOverlayToolCall(
      call({ items: [{ kind: "box", target: "the hole", text: "hole" }] }),
      harness.dependencies,
    );

    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({ text: "hole" });
  });

  test.each([
    [{ kind: "line", target: "the hole" }, "kind must be box, arrow, ring, outline or label"],
    [{ kind: "box", target: "the hole", to: "the letter A" }, "to only goes with an arrow item"],
    [{ kind: "arrow", to: "the hole" }, "items.0.target"],
  ])("answers %j with a short reason and draws nothing", async (item, reason) => {
    const harness = createHarness({ found: FOUND });
    const output = await answerOverlayToolCall(call({ items: [item] }), harness.dependencies);

    expect(JSON.stringify(output)).toContain(reason);
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("tells the model that an arrow is not a shape", () => {
    const parsed = OverlayArgumentsSchema.safeParse({ ["shapes"]: [{ kind: "arrow" }] });

    expect(parsed.error?.issues[0]?.message).toContain("use an arrow item");
  });

  test("reports dropped shapes with a reason", async () => {
    const harness = createHarness();
    const output = await answerOverlayToolCall(
      call({
        ["shapes"]: [{ kind: "arrow" }, { kind: "circle", center: { x: 1, y: 1 }, radius: 9 }],
      }),
      harness.dependencies,
    );

    expect(output).toMatchObject({
      droppedFigureCount: 1,
      reason: expect.stringContaining("use an arrow item"),
    });
  });
});
