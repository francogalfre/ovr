import { describe, expect, test } from "bun:test";

import { renderFigure } from "@/overlay/kinds/figures";
import type { Figure } from "@ovr/contracts/overlay/figures";
import type { DrawingPalette, DrawingRenderContext, ProjectionRequest } from "@/overlay/schema";

import { createFakeDrawingSurface } from "@tests/overlay/fakes";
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

function createContext(surface: FakeDrawingSurface): DrawingRenderContext {
  return {
    surface,
    projection,
    palette,
    progress: 1,
    nowInMilliseconds: 0,
    prefersReducedMotion: true,
  };
}

function renderSingle(figure: Figure): FakeDrawingSurface {
  const surface = createFakeDrawingSurface();

  renderFigure(figure, createContext(surface));

  return surface;
}

describe("freeform figure renderers", () => {
  test("draws a smooth path through projected points", () => {
    const surface = renderSingle({
      kind: "path",
      points: [
        { x: 100, y: 100 },
        { x: 300, y: 400 },
        { x: 600, y: 200 },
      ],
      closed: false,
      smooth: true,
      color: "signal",
      width: "medium",
    });

    expect(surface.operations).toContain("moveTo");
    expect(surface.operations).toContain("quadraticCurveTo");
    expect(surface.strokes).toHaveLength(2);
    expect(surface.strokes[1]?.style).toBe(palette.signal);
    expect(surface.strokes[1]?.shadowBlur).toBeGreaterThan(0);
  });

  test("draws a closed straight path with the requested color and width", () => {
    const surface = renderSingle({
      kind: "path",
      points: [
        { x: 100, y: 100 },
        { x: 300, y: 400 },
        { x: 600, y: 200 },
      ],
      closed: true,
      smooth: false,
      color: "corona",
      width: "thick",
    });

    expect(surface.operations).toContain("closePath");
    expect(surface.strokes[1]?.style).toBe(palette.corona);
    expect(surface.strokes[1]?.lineWidth).toBe(5);
  });

  test("draws a circle with a round radius independent of video aspect", () => {
    const surface = renderSingle({
      kind: "circle",
      center: { x: 500, y: 500 },
      radius: 100,
      color: "signal",
      width: "thin",
    });

    expect(surface.arcs).toHaveLength(1);
    expect(surface.arcs[0]?.x).toBeCloseTo(400, 5);
    expect(surface.arcs[0]?.y).toBeCloseTo(300, 5);
    expect(surface.arcs[0]?.radius).toBeCloseTo(60, 5);
    expect(surface.strokes[1]?.lineWidth).toBe(2);
  });

  test("draws a line between two points", () => {
    const surface = renderSingle({
      kind: "line",
      from: { x: 250, y: 250 },
      to: { x: 750, y: 750 },
      color: "signal",
      width: "medium",
    });

    expect(surface.operations).toContain("moveTo");
    expect(surface.operations).toContain("lineTo");
    expect(surface.strokes).toHaveLength(2);
  });

  test("draws text with a dark outline and the requested size", () => {
    const surface = renderSingle({
      kind: "text",
      at: { x: 500, y: 500 },
      text: "add salt",
      size: "large",
      color: "corona",
    });

    expect(surface.texts).toHaveLength(1);
    expect(surface.texts[0]?.text).toBe("add salt");
    expect(surface.texts[0]?.fillStyle).toBe(palette.corona);
    expect(surface.strokeTexts).toHaveLength(1);
    expect(surface.strokeTexts[0]?.strokeStyle).toBe(palette.umbra);
    expect(surface.font).toContain("30px");
  });

  test("draws a label next to a figure", () => {
    const surface = renderSingle({
      kind: "line",
      from: { x: 100, y: 100 },
      to: { x: 300, y: 300 },
      color: "signal",
      width: "medium",
      label: "olive oil",
    });

    expect(surface.texts.map((text) => text.text)).toContain("olive oil");
  });

  test("draws a smiley with a face circle, eyes and a smile path", () => {
    const surface = renderSingle({
      kind: "smiley",
      at: { x: 500, y: 500 },
      size: 150,
      color: "signal",
      width: "medium",
    });

    expect(surface.arcs.length).toBeGreaterThanOrEqual(3);
    expect(surface.fills).toHaveLength(2);
    expect(surface.operations).toContain("quadraticCurveTo");
    expect(surface.strokes.length).toBeGreaterThanOrEqual(4);
  });

  test("draws every ready-made composite", () => {
    const checkmark = renderSingle({
      kind: "checkmark",
      at: { x: 500, y: 500 },
      size: 120,
      color: "signal",
      width: "medium",
    });
    const cross = renderSingle({
      kind: "cross",
      at: { x: 500, y: 500 },
      size: 120,
      color: "error",
      width: "medium",
    });
    const star = renderSingle({
      kind: "star",
      at: { x: 500, y: 500 },
      size: 120,
      color: "signal",
      width: "medium",
    });
    const underline = renderSingle({
      kind: "underline",
      at: { x: 500, y: 500 },
      size: 120,
      color: "signal",
      width: "medium",
    });

    expect(checkmark.strokes).toHaveLength(2);
    expect(cross.strokes).toHaveLength(4);
    expect(cross.strokes[1]?.style).toBe(palette.error);
    expect(star.strokes).toHaveLength(2);
    expect(star.operations).toContain("closePath");
    expect(underline.operations).toContain("quadraticCurveTo");
  });
});
