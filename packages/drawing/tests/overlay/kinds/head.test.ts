import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";
import { FigureSchema } from "@ovr/contracts/overlay/figures";

import { renderLine } from "@ovr/drawing/overlay/kinds/line";
import { renderPath } from "@ovr/drawing/overlay/kinds/path";
import { trimForHead } from "@ovr/drawing/overlay/trim";

import {
  createFakeDrawingSurface,
  createFakePath,
  TEST_PALETTE,
} from "@ovr/drawing/tests/overlay/fakes";
import type { FakeDrawingSurface } from "@ovr/drawing/tests/overlay/fakes";

function context(surface: FakeDrawingSurface) {
  return {
    surface,
    projection: {
      videoSize: { width: 1000, height: 1000 },
      canvasSize: { width: 1000, height: 1000 },
      isMirrored: false,
    },
    palette: TEST_PALETTE,
    progress: 1,
    createPath: createFakePath,
  };
}

function draw(figure: JsonObject): FakeDrawingSurface {
  const surface = createFakeDrawingSurface();
  const parsed = FigureSchema.parse(figure);

  if (parsed.kind === "line") {
    renderLine(parsed, context(surface));
  }

  if (parsed.kind === "path") {
    renderPath(parsed, context(surface));
  }

  return surface;
}

const LINE = { kind: "line", from: { x: 100, y: 100 }, to: { x: 300, y: 100 } };

const PATH = {
  kind: "path",
  points: [
    { x: 100, y: 100 },
    { x: 300, y: 100 },
    { x: 300, y: 300 },
  ],
};

describe("freeform arrow heads", () => {
  test("puts a filled head on a line that asks for one", () => {
    expect(draw({ ...LINE, arrow: true }).fills).toHaveLength(1);
    expect(draw(LINE).fills).toHaveLength(0);
  });

  test("puts a filled head on a straight and a smooth path", () => {
    expect(draw({ ...PATH, arrow: true }).fills).toHaveLength(1);
    expect(draw({ ...PATH, arrow: true, smooth: true }).fills).toHaveLength(1);
    expect(draw(PATH).fills).toHaveLength(0);
  });

  test("ignores an arrow flag that is not a boolean", () => {
    expect(draw({ ...LINE, arrow: "yes" }).fills).toHaveLength(0);
  });

  test("ends the line at the base of the head", () => {
    const { points, head } = trimForHead(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 105, y: 0 },
      ],
      12,
    );

    expect(head).toEqual({ tip: { x: 105, y: 0 }, base: { x: 93, y: 0 } });
    expect(points).toEqual([
      { x: 0, y: 0 },
      { x: 93, y: 0 },
    ]);
  });

  test("keeps only the head when the path is shorter than it", () => {
    const { points, head } = trimForHead(
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
      ],
      8,
    );

    expect(points).toEqual([]);
    expect(head?.tip).toEqual({ x: 5, y: 0 });
  });
});
