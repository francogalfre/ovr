import { describe, expect, test } from "bun:test";

import { projectPoint, projectRadius } from "@ovr/drawing/overlay/project";
import { placeSketches } from "@ovr/drawing/screen/place";
import type { SketchPlacementRequest } from "@ovr/drawing/screen/schema";

import { SQUARE_STROKES } from "@ovr/drawing/tests/screen/fakes";

const VIDEO_SIZE = { width: 1280, height: 720 };

const LANDSCAPE = { width: 1280, height: 720 };

const PORTRAIT = { width: 390, height: 844 };

function place(count: number, overrides: Partial<SketchPlacementRequest> = {}) {
  const request: SketchPlacementRequest = {
    pictures: Array.from({ length: count }, (_, index) => ({
      subject: `thing ${index}`,
      label: undefined,
      strokes: SQUARE_STROKES,
    })),
    placement: "center",
    at: null,
    size: "medium",
    videoSize: VIDEO_SIZE,
    displaySize: LANDSCAPE,
    isMirrored: false,
    ...overrides,
  };
  const projection = {
    videoSize: request.videoSize,
    canvasSize: request.displaySize,
    isMirrored: request.isMirrored,
  };

  return placeSketches(request).map((figure) => {
    const center = projectPoint(figure.center, projection);
    const side = projectRadius(figure.size, projection);

    return { x: center.x, y: center.y, side };
  });
}

describe("placeSketches", () => {
  test.each([
    ["landscape", LANDSCAPE, false],
    ["portrait", PORTRAIT, false],
    ["mirrored portrait", PORTRAIT, true],
    ["mirrored landscape", LANDSCAPE, true],
  ])("keeps six drawings visible and apart in %s", (_, displaySize, isMirrored) => {
    const boxes = place(6, { displaySize, isMirrored });

    expect(boxes).toHaveLength(6);

    for (const [index, box] of boxes.entries()) {
      expect(box.x - box.side / 2).toBeGreaterThanOrEqual(0);
      expect(box.x + box.side / 2).toBeLessThanOrEqual(displaySize.width);
      expect(box.y - box.side / 2).toBeGreaterThanOrEqual(0);
      expect(box.y + box.side / 2).toBeLessThan(displaySize.height - 150);

      for (const other of boxes.slice(index + 1)) {
        const gap = Math.max(Math.abs(other.x - box.x), Math.abs(other.y - box.y));

        expect(gap).toBeGreaterThanOrEqual(box.side);
      }
    }
  });

  test("leaves the phone header and the step free", () => {
    const boxes = place(6, { displaySize: PORTRAIT });

    for (const box of boxes) {
      expect(box.y - box.side / 2).toBeGreaterThanOrEqual(140);
    }
  });

  test("keeps left on the left of the screen with a mirrored camera", () => {
    const [box] = place(1, { placement: "left", isMirrored: true });

    expect(box?.x).toBeLessThan(LANDSCAPE.width / 2);
  });

  test("grows with the requested size", () => {
    const [small] = place(1, { size: "small" });
    const [large] = place(1, { size: "large" });

    expect(large?.side).toBeGreaterThan(small?.side ?? 0);
  });

  test("centers on a spot and stays on screen at an edge", () => {
    const [inside] = place(1, { at: { x: 300, y: 400 } });
    const [edge] = place(1, { at: { x: 1000, y: 1000 }, placement: "left" });

    expect(inside?.x).toBeCloseTo(384);
    expect(edge?.x).toBeGreaterThan(LANDSCAPE.width / 2);
    expect((edge?.x ?? 0) + (edge?.side ?? 0) / 2).toBeLessThanOrEqual(LANDSCAPE.width);
    expect((edge?.y ?? 0) + (edge?.side ?? 0) / 2).toBeLessThanOrEqual(LANDSCAPE.height);
  });
});
