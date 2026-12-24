import { describe, expect, test } from "bun:test";

import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import {
  createArrowDrawing,
  createBoxDrawing,
  createLabelDrawing,
  createRingDrawing,
} from "@ovr/drawing/tests/overlay/fakes";

import type { TrackingRole } from "@ovr/vision/tracking/schema";
import { listDrawingTargets, updateDrawingWithTargets } from "@ovr/vision/tracking/targets";

describe("listDrawingTargets", () => {
  test("uses the center for a ring and a label", () => {
    expect(listDrawingTargets(createRingDrawing())).toEqual([
      { id: "ring-1:center", role: "center", point: { x: 500, y: 500 } },
    ]);
    expect(listDrawingTargets(createLabelDrawing())).toEqual([
      { id: "label-1:center", role: "center", point: { x: 500, y: 500 } },
    ]);
  });

  test("uses both ends for an arrow", () => {
    expect(listDrawingTargets(createArrowDrawing())).toEqual([
      { id: "arrow-1:from", role: "from", point: { x: 300, y: 400 } },
      { id: "arrow-1:to", role: "to", point: { x: 600, y: 500 } },
    ]);
  });

  test("uses the center for a box", () => {
    expect(listDrawingTargets(createBoxDrawing())).toEqual([
      { id: "box-1:center", role: "center", point: { x: 400, y: 375 } },
    ]);
  });
});

describe("updateDrawingWithTargets", () => {
  test("moves a box with its center and keeps its size", () => {
    const trackedPoints = new Map<TrackingRole, NormalizedPoint>([["center", { x: 450, y: 425 }]]);
    const updatedDrawing = updateDrawingWithTargets(createBoxDrawing(), trackedPoints);

    expect(updatedDrawing.kind).toBe("box");

    if (updatedDrawing.kind !== "box") {
      throw new Error("Expected a box drawing");
    }

    expect(updatedDrawing.box).toEqual({ x: 350, y: 350, width: 200, height: 150 });
  });

  test("moves both arrow ends", () => {
    const trackedPoints = new Map<TrackingRole, NormalizedPoint>([
      ["from", { x: 320, y: 420 }],
      ["to", { x: 620, y: 520 }],
    ]);
    const updatedDrawing = updateDrawingWithTargets(createArrowDrawing(), trackedPoints);

    expect(updatedDrawing).toMatchObject({
      kind: "arrow",
      from: { x: 320, y: 420 },
      to: { x: 620, y: 520 },
    });
  });

  test("moves a ring center", () => {
    const trackedPoints = new Map<TrackingRole, NormalizedPoint>([["center", { x: 520, y: 480 }]]);
    const updatedDrawing = updateDrawingWithTargets(createRingDrawing(), trackedPoints);

    expect(updatedDrawing).toMatchObject({ kind: "ring", center: { x: 520, y: 480 } });
  });
});
