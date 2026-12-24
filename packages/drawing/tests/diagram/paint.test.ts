import { describe, expect, test } from "bun:test";

import { paintLink } from "@ovr/drawing/diagram/paint";
import { buildArrowhead } from "@ovr/drawing/diagram/route";

import {
  createFakeDrawingSurface,
  createFakePath,
  TEST_PALETTE,
} from "@ovr/drawing/tests/overlay/fakes";

describe("paintLink", () => {
  test("stops the line at the arrowhead base", () => {
    const link = buildArrowhead({
      start: { x: 0, y: 0 },
      control: { x: 50, y: 0 },
      end: { x: 100, y: 0 },
    });
    const surface = createFakeDrawingSurface();
    const lineEnds: number[] = [];
    surface.quadraticCurveTo = (_controlX, _controlY, x) => {
      lineEnds.push(x);
    };

    paintLink({ ...link, caption: null }, 1, {
      surface,
      palette: TEST_PALETTE,
      projection: {
        videoSize: { width: 1, height: 1 },
        canvasSize: { width: 1, height: 1 },
        isMirrored: true,
      },
      progress: 1,
      createPath: createFakePath,
    });

    expect(lineEnds).toEqual([90]);
    expect(link.head[0]).toEqual({ x: 100, y: 0 });
  });
});
