import { describe, expect, test } from "bun:test";

import type { BoxDrawing, LabelDrawing, OutlineDrawing } from "@ovr/contracts/overlay/drawing";

import { moveDrawing, movePoint } from "@/tracking/geometry";
import type { Pose } from "@/tracking/schema";

import { createArrowDrawing, createBoxDrawing, createLabelDrawing } from "@tests/overlay/fakes";

const FRAME = { width: 1000, height: 1000 };

const POSE: Pose = { cosine: 1.2, sine: 0, x: 10, y: -20 };

describe("movePoint", () => {
  test("moves a normalized point by the pose in pixels", () => {
    const moved = movePoint(POSE, { x: 400, y: 500 }, FRAME);

    expect(moved.x).toBeCloseTo(400 * 1.2 + 10, 5);
    expect(moved.y).toBeCloseTo(500 * 1.2 - 20, 5);
  });

  test("scales with the frame aspect ratio", () => {
    const moved = movePoint(POSE, { x: 500, y: 500 }, { width: 640, height: 360 });

    expect(moved.x).toBeCloseTo((((500 / 1000) * 640 * 1.2 + 10) / 640) * 1000, 4);
    expect(moved.y).toBeCloseTo((((500 / 1000) * 360 * 1.2 - 20) / 360) * 1000, 4);
  });
});

describe("moveDrawing", () => {
  test("moves every point of an outline", () => {
    const drawing: OutlineDrawing = {
      id: "outline-1",
      kind: "outline",
      style: "normal",
      target: "mug",
      points: [
        { x: 300, y: 300 },
        { x: 600, y: 300 },
        { x: 600, y: 600 },
      ],
    };
    const moved = moveDrawing(drawing, new Map([["center", POSE]]), FRAME);

    if (moved.kind !== "outline") {
      throw new Error("Expected an outline");
    }

    for (const [index, point] of drawing.points.entries()) {
      const expected = movePoint(POSE, point, FRAME);

      expect(moved.points[index]?.x).toBeCloseTo(expected.x, 5);
      expect(moved.points[index]?.y).toBeCloseTo(expected.y, 5);
    }
  });

  test("resizes a box with the scale and moves its center", () => {
    const drawing: BoxDrawing = {
      ...createBoxDrawing(),
      box: { x: 300, y: 300, width: 200, height: 150 },
    };
    const moved = moveDrawing(drawing, new Map([["center", POSE]]), FRAME);

    if (moved.kind !== "box") {
      throw new Error("Expected a box");
    }

    expect(moved.box.width).toBeCloseTo(240, 5);
    expect(moved.box.height).toBeCloseTo(180, 5);
    expect(moved.box.x).toBeCloseTo(400 * 1.2 + 10 - 120, 5);
    expect(moved.box.y).toBeCloseTo(375 * 1.2 - 20 - 90, 5);
  });

  test("scales a label and moves both ends of an arrow", () => {
    const label: LabelDrawing = createLabelDrawing();
    const movedLabel = moveDrawing(label, new Map([["center", POSE]]), FRAME);
    const movedArrow = moveDrawing(
      createArrowDrawing(),
      new Map([
        ["from", POSE],
        ["to", POSE],
      ]),
      FRAME,
    );

    expect(movedLabel.kind === "label" ? movedLabel.scale : 0).toBeCloseTo(1.2, 5);
    expect(movedArrow).toMatchObject({
      kind: "arrow",
      from: movePoint(POSE, createArrowDrawing().from, FRAME),
      to: movePoint(POSE, createArrowDrawing().to, FRAME),
    });
  });
});
