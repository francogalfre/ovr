import { describe, expect, test } from "bun:test";

import type { PointFound } from "@ovr/contracts/point/schema";

import { answerOverlayToolCall } from "@ovr/drawing/overlay/tool";
import { createHarness, pointFound } from "@ovr/drawing/tests/overlay/harness";

const HAMMER_BOX = [400, 400, 600, 600] as const;

async function markAll(marks: ReadonlyArray<{ kind: string; found: PointFound }>) {
  const harness = createHarness();

  await marks.reduce(async (previous, { kind, found }, index) => {
    await previous;
    await answerOverlayToolCall(
      {
        callId: `call-${index}`,
        name: "overlay",
        arguments: { items: [{ kind, target: found.label }] },
      },
      { ...harness.dependencies, findPoints: async () => ({ found: [found] }) },
    );
  }, Promise.resolve());

  return harness.drawingStore.getDrawings().map((entry) => entry.drawing);
}

describe("one mark per thing", () => {
  test("replaces the mark of the same label and keeps its id and ink", async () => {
    const drawings = await markAll([
      { kind: "box", found: pointFound("the hammer", 500, 500, [...HAMMER_BOX]) },
      { kind: "box", found: pointFound("hammer", 300, 300, [200, 200, 400, 400]) },
    ]);

    expect(drawings).toHaveLength(1);
    expect(drawings[0]).toMatchObject({ id: "call-0-box-1", target: "hammer" });
  });

  test("replaces a mark of another kind with the same label", async () => {
    const drawings = await markAll([
      { kind: "box", found: pointFound("the hammer", 500, 500, [...HAMMER_BOX]) },
      { kind: "ring", found: pointFound("the hammer", 500, 500, [...HAMMER_BOX]) },
    ]);

    expect(drawings.map((drawing) => drawing.id)).toEqual(["call-1-ring-1"]);
  });

  test("replaces a box that covers the same thing under another name", async () => {
    const drawings = await markAll([
      { kind: "box", found: pointFound("the hammer", 500, 500, [...HAMMER_BOX]) },
      { kind: "box", found: pointFound("the tool", 500, 500, [405, 405, 600, 600]) },
    ]);

    expect(drawings).toHaveLength(1);
  });

  test("keeps the marks of two different things", async () => {
    const drawings = await markAll([
      { kind: "box", found: pointFound("the hammer", 500, 500, [...HAMMER_BOX]) },
      { kind: "box", found: pointFound("the saw", 200, 200, [100, 100, 300, 300]) },
    ]);

    expect(drawings).toHaveLength(2);
  });
});
