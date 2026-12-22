import { describe, expect, test } from "bun:test";

import {
  GLOW_BLUR_IN_PIXELS,
  MARK_STROKE_IN_PIXELS,
  OUTLINE_WIDTH_IN_PIXELS,
} from "@/overlay/limits";
import { renderArrow } from "@/overlay/kinds/arrow";
import { renderBox } from "@/overlay/kinds/box";
import { renderLabel } from "@/overlay/kinds/label";
import { renderRing } from "@/overlay/kinds/ring";
import { renderDrawing } from "@/overlay/render";
import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type {
  DrawingPalette,
  DrawingRenderContext,
  DrawingRenderRequest,
  ProjectionRequest,
} from "@/overlay/schema";

import {
  createArrowDrawing,
  createBoxDrawing,
  createFakeDrawingSurface,
  createLabelDrawing,
  createRingDrawing,
} from "@tests/overlay/fakes";
import type { FakeDrawingSurface } from "@tests/overlay/fakes";

const palette: DrawingPalette = {
  signal: "#signal",
  corona: "#corona",
  error: "#error",
  umbra: "#umbra",
};

const projection: ProjectionRequest = {
  videoSize: { width: 1920, height: 1080 },
  canvasSize: { width: 800, height: 600 },
  isMirrored: false,
};

function createContext(surface: FakeDrawingSurface, progress: number): DrawingRenderContext {
  return {
    surface,
    projection,
    palette,
    progress,
    nowInMilliseconds: 0,
    prefersReducedMotion: true,
  };
}

function createRenderRequest(surface: FakeDrawingSurface): DrawingRenderRequest {
  return {
    surface,
    projection,
    palette,
    nowInMilliseconds: 1000,
    prefersReducedMotion: false,
  };
}

describe("drawing renderers", () => {
  test("draws a ring with a soft glow, a dark outline and the mark color", () => {
    const surface = createFakeDrawingSurface();

    renderRing(createRingDrawing(), createContext(surface, 1));

    expect(surface.strokes).toHaveLength(2);
    expect(surface.strokes[0]?.style).toBe(palette.umbra);
    expect(surface.strokes[0]?.lineWidth).toBe(MARK_STROKE_IN_PIXELS + 2 * OUTLINE_WIDTH_IN_PIXELS);
    expect(surface.strokes[1]?.style).toBe(palette.signal);
    expect(surface.strokes[1]?.lineWidth).toBe(MARK_STROKE_IN_PIXELS);
    expect(surface.strokes[1]?.shadowColor).toBe(palette.signal);
    expect(surface.strokes[1]?.shadowBlur).toBe(GLOW_BLUR_IN_PIXELS);
    expect(surface.operations).toContain("arc");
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

    expect(surface.strokes[1]?.style).toBe(palette.error);
  });

  test("draws a curved arrow with an arrowhead and outline", () => {
    const surface = createFakeDrawingSurface();
    const drawing = { ...createArrowDrawing(), style: "error" as const };

    renderArrow(drawing, createContext(surface, 1));

    expect(surface.operations).toContain("quadraticCurveTo");
    expect(surface.operations).toContain("lineTo");
    expect(surface.strokes).toHaveLength(4);
    expect(surface.strokes[1]?.style).toBe(palette.error);
    expect(surface.strokes[3]?.style).toBe(palette.error);
  });

  test("draws a box with rounded corner brackets and outline", () => {
    const surface = createFakeDrawingSurface();
    const drawing = { ...createBoxDrawing(), style: "error" as const };

    renderBox(drawing, createContext(surface, 1));

    expect(surface.operations).toContain("quadraticCurveTo");
    expect(surface.operations).toContain("moveTo");
    expect(surface.operations).toContain("lineTo");
    expect(surface.strokes).toHaveLength(8);
    expect(surface.strokes[1]?.style).toBe(palette.error);
    expect(surface.strokes[7]?.style).toBe(palette.error);
  });

  test("draws a label with a readable background and text", () => {
    const surface = createFakeDrawingSurface();
    const drawing = { ...createLabelDrawing(), style: "error" as const };

    renderLabel(drawing, createContext(surface, 1));

    expect(surface.fills).toEqual([palette.umbra, palette.error]);
    expect(surface.texts).toHaveLength(1);
    expect(surface.texts[0]?.text).toBe("Step 2");
    expect(surface.texts[0]?.fillStyle).toBe(palette.umbra);
    expect(surface.font).toBe('600 18px "Geist Variable", ui-sans-serif, system-ui, sans-serif');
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
});

function createRingEntry(): DrawingEntry {
  return {
    drawing: createRingDrawing(),
    createdAtInMilliseconds: 0,
    expiresAtInMilliseconds: null,
    isVisible: true,
  };
}
