import { describe, expect, test } from "bun:test";

import type { BoxDrawing, LabelDrawing, OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import {
  createArrowDrawing,
  createBoxDrawing,
  createLabelDrawing,
} from "@ovr/drawing/tests/overlay/fakes";

import { moveDrawing, movePoint } from "@ovr/vision/tracking/geometry";
import type { Pose } from "@ovr/vision/tracking/schema";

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
      from: movePoint(POSE, { x: 300, y: 400 }, FRAME),
      to: movePoint(POSE, createArrowDrawing().to, FRAME),
    });
  });
});

describe("moveDrawing for corners and pointing arrows", () => {
  const TURNED: Pose = { cosine: 1.5 * Math.cos(0.3), sine: 1.5 * Math.sin(0.3), x: 0, y: 0 };

  test("turns and grows a box without stretching it", () => {
    const moved = moveDrawing(createBoxDrawing(), new Map([["center", TURNED]]), FRAME);

    if (moved.kind !== "box") {
      throw new Error("Expected a box");
    }

    expect(moved.turn).toBeCloseTo(0.3, 5);
    expect(moved.box.width).toBeCloseTo(300, 5);
    expect(moved.box.height).toBeCloseTo(225, 5);
  });

  test("moves only the tip of a pointing arrow with its box", () => {
    const moved = moveDrawing(
      {
        id: "pointer-1",
        kind: "arrow",
        style: "normal",
        target: "key",
        to: { x: 400, y: 500 },
        tipBox: { x: 380, y: 480, width: 40, height: 40 },
      },
      new Map([["to", POSE]]),
      FRAME,
    );

    if (moved.kind !== "arrow") {
      throw new Error("Expected an arrow");
    }

    expect(moved.from).toBeUndefined();
    expect(moved.to).toEqual(movePoint(POSE, { x: 400, y: 500 }, FRAME));
    expect(moved.tipBox?.width).toBeCloseTo(48, 5);
  });
});
