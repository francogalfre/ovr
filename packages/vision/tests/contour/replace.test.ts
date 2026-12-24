import { describe, expect, test } from "bun:test";

import type { BoxDrawing, OutlineDrawing } from "@ovr/contracts/overlay/drawing";

import { buildCorrectionTarget, replaceOutline } from "@ovr/vision/contour/replace";

const OUTLINE: OutlineDrawing = {
  id: "call-1-outline-1",
  kind: "outline",
  style: "normal",
  target: "mug",
  color: "blue",
  text: "Mug",
  points: [
    { x: 200, y: 200 },
    { x: 800, y: 200 },
    { x: 800, y: 800 },
    { x: 200, y: 800 },
  ],
};

const DOUBTFUL_BOX: BoxDrawing = {
  id: "call-1-outline-1",
  kind: "box",
  style: "normal",
  target: "mug",
  color: "yellow",
  text: "Mug",
  box: { x: 200, y: 200, width: 600, height: 600 },
  canBecomeOutline: true,
};

const PLAIN_BOX: BoxDrawing = {
  id: "call-1-box-1",
  kind: "box",
  style: "normal",
  target: "shelf",
  box: { x: 200, y: 200, width: 600, height: 600 },
};

describe("buildCorrectionTarget", () => {
  test("takes the box, point and seed ring from an outline", () => {
    const target = buildCorrectionTarget(OUTLINE);

    expect(target?.box).toEqual([200, 200, 800, 800]);
    expect(target?.point).toEqual([500, 500]);
    expect(target?.seed).toEqual([
      [200, 200],
      [200, 800],
      [800, 800],
      [800, 200],
    ]);
  });

  test("takes the corners of a box that may become an outline", () => {
    const target = buildCorrectionTarget(DOUBTFUL_BOX);

    expect(target?.box).toEqual([200, 200, 800, 800]);
    expect(target?.isBoxSeed).toBe(true);
    expect(target?.seed).toEqual([
      [200, 200],
      [200, 800],
      [800, 800],
      [800, 200],
    ]);
  });

  test("ignores boxes the user asked for and tiny marks", () => {
    expect(buildCorrectionTarget(PLAIN_BOX)).toBeNull();
    expect(
      buildCorrectionTarget({
        ...OUTLINE,
        points: [
          { x: 500, y: 500 },
          { x: 505, y: 500 },
          { x: 505, y: 505 },
        ],
      }),
    ).toBeNull();
  });
});

describe("replaceOutline", () => {
  test("replaces an outline's points and keeps its ink, text and identity", () => {
    const replaced = replaceOutline(OUTLINE, [
      [210, 210],
      [210, 790],
      [790, 790],
    ]);

    expect(replaced).toMatchObject({
      id: OUTLINE.id,
      kind: "outline",
      style: "normal",
      target: "mug",
      color: "blue",
      text: "Mug",
    });

    if (replaced?.kind !== "outline") {
      throw new Error("Expected an outline");
    }

    expect(replaced.points).toEqual([
      { x: 210, y: 210 },
      { x: 790, y: 210 },
      { x: 790, y: 790 },
    ]);
  });

  test("turns a doubtful box into an outline that keeps its ink and text", () => {
    const replaced = replaceOutline(DOUBTFUL_BOX, [
      [210, 210],
      [210, 790],
      [790, 790],
    ]);

    expect(replaced).toEqual({
      id: DOUBTFUL_BOX.id,
      kind: "outline",
      style: "normal",
      target: "mug",
      color: "yellow",
      text: "Mug",
      points: [
        { x: 210, y: 210 },
        { x: 790, y: 210 },
        { x: 790, y: 790 },
      ],
    });
  });

  test("leaves a plain box alone", () => {
    expect(replaceOutline(PLAIN_BOX, [[210, 210]])).toBeNull();
  });
});
