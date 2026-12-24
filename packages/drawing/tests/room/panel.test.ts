import { describe, expect, test } from "bun:test";

import { projectToCanvas } from "@ovr/drawing/room/cast";
import type { RoomVector, RoomView } from "@ovr/drawing/room/geometry";
import { planPanels } from "@ovr/drawing/room/panel";

const VIEW: RoomView = {
  position: [0, 1.35, 0],
  rotation: [0, 0, 0, 1],
  projection: [3, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, -1, -1, 0, 0, -0.02, 0],
  canvasSize: { width: 390, height: 844 },
  points: [
    [0, 1.35, -2],
    [0.02, 1.36, -2],
    [-0.02, 1.34, -2],
  ],
};

const FIGURE = {
  kind: "sketch",
  center: { x: 500, y: 500 },
  size: 200,
  strokes: [{ path: "M10 10L90 90", color: "white" }],
} as const;

function plan(points: readonly RoomVector[], fallbackSpot: RoomVector | null) {
  return planPanels({
    view: { ...VIEW, points },
    videoSize: { width: 1080, height: 1920 },
    displaySize: { width: 390, height: 844 },
    at: { x: 500, y: 500 },
    fallbackSpot,
    figures: [FIGURE],
  });
}

describe("planPanels", () => {
  test("stands a panel on the depth of the thing it points at, facing the user", () => {
    const [placed] = plan(VIEW.points, null);
    const spot = placed?.spot ?? [0, 0, 0];
    const center: RoomVector = [spot[0], spot[1] + 0.1, spot[2]];

    expect(spot[2]).toBeCloseTo(-2);
    expect(projectToCanvas(VIEW, center)?.horizontal).toBeCloseTo(0.5);
    expect(placed?.panel.toward).toEqual(VIEW.position);
    expect(placed?.widthInUnits).toBeGreaterThan(0);
  });

  test("uses the surface under the point when the room has no detail there", () => {
    const [placed] = plan([], [0, 0.7, -1.5]);

    expect(placed?.spot[2]).toBeCloseTo(-1.5);
  });

  test("places nothing without a depth", () => {
    expect(plan([], null)).toEqual([]);
  });
});
