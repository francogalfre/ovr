import { describe, expect, test } from "bun:test";

import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";

import { MARK_STROKE_IN_PIXELS, OUTLINE_WIDTH_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import { renderArrow } from "@ovr/drawing/overlay/kinds/arrow";
import { renderBox } from "@ovr/drawing/overlay/kinds/box";
import { renderLabel } from "@ovr/drawing/overlay/kinds/label";
import { renderRing } from "@ovr/drawing/overlay/kinds/ring";
import { renderDrawing } from "@ovr/drawing/overlay/render";
import type {
  DrawingRenderContext,
  DrawingRenderRequest,
  ProjectionRequest,
} from "@ovr/drawing/overlay/schema";

import {
  createArrowDrawing,
  createBoxDrawing,
  createFakeDrawingSurface,
  createLabelDrawing,
  createRingDrawing,
  createFakePath,
  TEST_PALETTE,
} from "@ovr/drawing/tests/overlay/fakes";
import type { FakeDrawingSurface } from "@ovr/drawing/tests/overlay/fakes";

const projection: ProjectionRequest = {
  videoSize: { width: 1920, height: 1080 },
  canvasSize: { width: 800, height: 600 },
  isMirrored: false,
};

function createContext(surface: FakeDrawingSurface, progress: number): DrawingRenderContext {
  return {
    surface,
    projection,
    palette: TEST_PALETTE,
    progress,
    createPath: createFakePath,
  };
}

function createRenderRequest(surface: FakeDrawingSurface): DrawingRenderRequest {
  return {
    surface,
    projection,
    palette: TEST_PALETTE,
    createPath: createFakePath,
    nowInMilliseconds: 1000,
    prefersReducedMotion: false,
  };
}

describe("drawing renderers", () => {
  test("draws a ring with a quiet outline, the white ink and no glow", () => {
    const surface = createFakeDrawingSurface();

    renderRing(createRingDrawing(), createContext(surface, 1));

    expect(surface.strokes).toHaveLength(2);
    expect(surface.strokes[0]?.style).toBe(TEST_PALETTE.outline);
    expect(surface.strokes[0]?.lineWidth).toBe(MARK_STROKE_IN_PIXELS + 2 * OUTLINE_WIDTH_IN_PIXELS);
    expect(surface.strokes[1]?.style).toBe(TEST_PALETTE.white);
    expect(surface.strokes[1]?.lineWidth).toBe(MARK_STROKE_IN_PIXELS);
    expect(surface.strokes.every((stroke) => stroke.shadowBlur === 0)).toBe(true);
    expect(surface.shadowColor).toBe("");
  });

  test("draws a mark progressively with a dash offset", () => {
    const surface = createFakeDrawingSurface();

    renderRing(createRingDrawing(), createContext(surface, 0.5));

    expect(surface.lineDashes).toContainEqual([expect.any(Number), expect.any(Number)]);
    expect(surface.strokes[0]?.lineDashOffset).toBeGreaterThan(0);
    expect(surface.strokes[1]?.lineDashOffset).toBeGreaterThan(0);
  });

  test("uses the error color for an error style ring", () => {
    const surface = createFakeDrawingSurface();
    const drawing = { ...createRingDrawing(), style: "error" as const };

    renderRing(drawing, createContext(surface, 1));

    expect(surface.strokes[1]?.style).toBe(TEST_PALETTE.red);
  });

  test("draws a curved arrow with an arrowhead and outline", () => {
    const surface = createFakeDrawingSurface();
    const drawing = { ...createArrowDrawing(), style: "error" as const };

    renderArrow(drawing, createContext(surface, 1));

    expect(surface.operations).toContain("quadraticCurveTo");
    expect(surface.operations).toContain("lineTo");
    expect(surface.strokes).toHaveLength(4);
    expect(surface.strokes[1]?.style).toBe(TEST_PALETTE.red);
    expect(surface.strokes[3]?.style).toBe(TEST_PALETTE.red);
  });

  test("draws a box with rounded corner brackets and outline", () => {
    const surface = createFakeDrawingSurface();
    const drawing = { ...createBoxDrawing(), style: "error" as const };

    renderBox(drawing, createContext(surface, 1));

    expect(surface.operations).toContain("quadraticCurveTo");
    expect(surface.operations).toContain("moveTo");
    expect(surface.operations).toContain("lineTo");
    expect(surface.strokes).toHaveLength(8);
    expect(surface.strokes[1]?.style).toBe(TEST_PALETTE.red);
    expect(surface.strokes[7]?.style).toBe(TEST_PALETTE.red);
  });

  test("draws a label with a readable background and text", () => {
    const surface = createFakeDrawingSurface();
    const drawing = { ...createLabelDrawing(), style: "error" as const };

    renderLabel(drawing, createContext(surface, 1));

    expect(surface.fills).toEqual([TEST_PALETTE.backdrop]);
    expect(surface.texts).toHaveLength(1);
    expect(surface.texts[0]?.text).toBe("Step 2");
    expect(surface.texts[0]?.fillStyle).toBe(TEST_PALETTE.red);
    expect(surface.font).toBe('500 15px "Geist Variable", ui-sans-serif, system-ui, sans-serif');
  });
});

describe("labels", () => {
  test("keeps a label near an edge inside the canvas", () => {
    const surface = createFakeDrawingSurface();

    renderLabel({ ...createLabelDrawing(), point: { x: 0, y: 0 } }, createContext(surface, 1));

    expect(surface.texts[0]?.x).toBeGreaterThan(0);
    expect(surface.texts[0]?.y).toBeGreaterThan(0);
  });
});

describe("renderDrawing", () => {
  test("saves and restores the drawing surface around the entrance transform", () => {
    const surface = createFakeDrawingSurface();
    const entry = createRingEntry();

    renderDrawing(entry, createRenderRequest(surface));

    expect(surface.saveCount).toBe(1);
    expect(surface.restoreCount).toBe(1);
    expect(surface.globalAlphaValues).toEqual([1]);
    expect(surface.operations).toContain("scale");
  });

  test("skips hidden drawings", () => {
    const surface = createFakeDrawingSurface();
    const entry: DrawingEntry = { ...createRingEntry(), isVisible: false };

    renderDrawing(entry, createRenderRequest(surface));

    expect(surface.strokes).toHaveLength(0);
  });

  test("draws an outline from its old ring while it morphs", () => {
    const surface = createFakeDrawingSurface();
    const oldPoints = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 200, y: 200 },
      { x: 100, y: 200 },
    ];
    const newPoints = [
      { x: 700, y: 700 },
      { x: 800, y: 700 },
      { x: 800, y: 800 },
      { x: 700, y: 800 },
    ];
    const entry: DrawingEntry = {
      drawing: {
        id: "outline-1",
        kind: "outline",
        style: "normal",
        target: "mug",
        points: newPoints,
      },
      createdAtInMilliseconds: 0,
      expiresAtInMilliseconds: null,
      isVisible: true,
      morph: { points: oldPoints, startedAtInMilliseconds: 1000 },
    };
    const request = {
      ...createRenderRequest(surface),
      projection: {
        videoSize: { width: 1000, height: 1000 },
        canvasSize: { width: 1000, height: 1000 },
        isMirrored: false,
      },
      nowInMilliseconds: 1000,
    };

    renderDrawing(entry, request);

    const xs = surface.curves.map((curve) => curve.x);

    expect(xs.length).toBeGreaterThan(0);
    expect(Math.max(...xs)).toBeLessThan(300);
  });
});

function createRingEntry(): DrawingEntry {
  return {
    drawing: createRingDrawing(),
    createdAtInMilliseconds: 0,
    expiresAtInMilliseconds: null,
    isVisible: true,
  };
}
