import { describe, expect, test } from "bun:test";

import type { OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { PointFound } from "@ovr/contracts/point/schema";
import { renderOutline } from "@ovr/drawing/overlay/kinds/outline";
import { handleOverlayToolCall } from "@ovr/drawing/overlay/tool";
import { createFakeDrawingSurface, createFakePath } from "@ovr/drawing/tests/overlay/fakes";
import { createHarness, pointFound } from "@ovr/drawing/tests/overlay/harness";

import { listDrawingTargets, updateDrawingWithTargets } from "@ovr/vision/tracking/targets";
import { buildTemplates } from "@ovr/vision/tracking/templates";

import { createNoiseFrame } from "@ovr/vision/tests/tracking/fakes";

const POINTS: NormalizedPoint[] = [
  { x: 400, y: 300 },
  { x: 600, y: 300 },
  { x: 700, y: 400 },
  { x: 700, y: 600 },
  { x: 600, y: 700 },
  { x: 400, y: 700 },
  { x: 300, y: 600 },
  { x: 300, y: 400 },
];

const DRAWING: OutlineDrawing = {
  id: "outline-1",
  kind: "outline",
  style: "normal",
  target: "mug",
  points: POINTS,
};

const OUTLINED: PointFound = {
  ...pointFound("mug", 500, 500, [300, 300, 700, 700]),
  ["outline"]: POINTS.map((point) => [point.y, point.x]),
};

async function drawMug(found: PointFound) {
  const harness = createHarness({ found: [found] });
  const output = await handleOverlayToolCall(
    {
      callId: "call-1",
      name: "overlay",
      arguments: {
        items: [
          { kind: "outline", target: "mug", text: "Mug" },
          { kind: "ring", target: "mug" },
        ],
      },
    },
    harness.dependencies,
  );

  return { harness, output, drawing: harness.drawingStore.getDrawings()[0]?.drawing };
}

describe("outline mark", () => {
  test("draws the contour from one point request shared with other marks", async () => {
    const { harness, output, drawing } = await drawMug(OUTLINED);

    expect(harness.pointRequests).toHaveLength(1);
    expect(harness.pointRequests[0]?.outlineLabels).toEqual(["mug"]);
    expect(drawing).toMatchObject({ kind: "outline", points: POINTS, text: "Mug" });
    expect(output.drawn).toHaveLength(2);
  });

  test("falls back to a box that keeps the name when there is no usable contour", async () => {
    const { drawing } = await drawMug(pointFound("mug", 500, 500, [300, 300, 700, 700]));

    expect(drawing).toMatchObject({
      kind: "box",
      box: { x: 300, y: 300, width: 400, height: 400 },
      text: "Mug",
    });
  });

  test("keeps every mark on its own target in one request", async () => {
    const harness = createHarness({ found: [OUTLINED, pointFound("spoon", 100, 200)] });

    await handleOverlayToolCall(
      {
        callId: "call-1",
        name: "overlay",
        arguments: {
          items: [
            { kind: "ring", target: "spoon" },
            { kind: "outline", target: "mug" },
          ],
        },
      },
      harness.dependencies,
    );
    const drawings = harness.drawingStore.getDrawings().map((entry) => entry.drawing);

    expect(harness.pointRequests).toHaveLength(1);
    expect(harness.pointRequests[0]?.outlineLabels).toEqual(["mug"]);
    expect(drawings).toMatchObject([
      { kind: "ring", target: "spoon" },
      { kind: "outline", target: "mug", points: POINTS },
    ]);
  });

  test("reports the target as missing without a contour or a box", async () => {
    const { output } = await drawMug(pointFound("mug", 500, 500));

    expect(output.missing).toEqual(["mug"]);
  });

  test("draws one closed smooth path with a quiet outline", () => {
    const surface = createFakeDrawingSurface();

    renderOutline(DRAWING, {
      surface,
      projection: {
        videoSize: { width: 1000, height: 1000 },
        canvasSize: { width: 1000, height: 1000 },
        isMirrored: false,
      },
      palette: {
        white: "white",
        yellow: "yellow",
        orange: "orange",
        red: "red",
        green: "green",
        blue: "blue",
        pink: "pink",
        brown: "brown",
        outline: "umbra",
        backdrop: "backdrop",
      },
      progress: 1,
      createPath: createFakePath,
    });

    expect(surface.strokes.map((stroke) => stroke.style)).toEqual(["umbra", "white"]);
    expect(surface.operations.filter((name) => name === "quadraticCurveTo").length).toBeGreaterThan(
      POINTS.length,
    );
    expect(surface.operations).toContain("closePath");
  });
});

describe("outline tracking", () => {
  test("moves the whole polygon by the tracked translation", () => {
    const moved = updateDrawingWithTargets(DRAWING, new Map([["center", { x: 520, y: 480 }]]));

    expect(moved).toMatchObject({ points: POINTS.map(({ x, y }) => ({ x: x + 20, y: y - 20 })) });
  });

  test("anchors inside the object when the middle of the object has no texture", () => {
    const frame = createNoiseFrame(0, 0);

    for (let row = 140; row < 220; row += 1) {
      frame.pixels.fill(128, row * frame.width + 280, row * frame.width + 360);
    }

    const [template] = buildTemplates(DRAWING, frame);
    const [target] = listDrawingTargets(DRAWING);

    expect(target?.point).toEqual({ x: 500, y: 500 });
    expect(template?.center).toEqual({ x: 288, y: 144 });
    expect(template?.offset).toEqual({ x: 32, y: 36 });
  });
});
