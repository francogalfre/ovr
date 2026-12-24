import { describe, expect, test } from "bun:test";

import type { RoomVector, RoomView } from "@ovr/drawing/room/geometry";

import { selectUnitsPerMeter } from "@/room/scale";

import { CANVAS_SIZE, LOOKING_DOWN_POSE } from "@tests/room/fakes";

function createView(points: readonly RoomVector[]): RoomView {
  return { ...LOOKING_DOWN_POSE, canvasSize: CANVAS_SIZE, points };
}

function planePoints(height: number, count: number): RoomVector[] {
  return Array.from({ length: count }, (_entry, index) => [
    ((index % 10) - 4.5) * 0.2,
    height,
    -0.6 - Math.floor(index / 10) * 0.2,
  ]);
}

describe("selectUnitsPerMeter", () => {
  test("uses meters when a raised plane exists", () => {
    const view = createView([...planePoints(0, 40), ...planePoints(0.7, 40)]);

    expect(selectUnitsPerMeter(view, 0.7)).toBe(1);
  });

  test("corrects a close plane that is the only surface", () => {
    const view = createView(planePoints(0, 40));

    expect(selectUnitsPerMeter(view, 0)).toBeCloseTo(2.7);
  });

  test("uses meters on the floor when other surfaces are above it", () => {
    const view = createView([...planePoints(0, 40), ...planePoints(0.7, 40)]);

    expect(selectUnitsPerMeter(view, 0)).toBe(1);
  });
});
