import { describe, expect, test } from "bun:test";

import {
  applyPose,
  hasPoseMoved,
  invertPose,
  measureScale,
  measureTurn,
  placePose,
  STILL_POSE,
} from "@ovr/vision/tracking/pose";
import type { Pose } from "@ovr/vision/tracking/schema";

const POSE: Pose = {
  cosine: 1.1 * Math.cos(0.2),
  sine: 1.1 * Math.sin(0.2),
  x: 12,
  y: -7,
};

describe("pose", () => {
  test("applies translation, scale and rotation around the origin", () => {
    expect(applyPose(STILL_POSE, { x: 10, y: 20 })).toEqual({ x: 10, y: 20 });
    expect(applyPose(POSE, { x: 100, y: 50 }).x).toBeCloseTo(
      1.1 * (Math.cos(0.2) * 100 - Math.sin(0.2) * 50) + 12,
      5,
    );
    expect(applyPose(POSE, { x: 100, y: 50 }).y).toBeCloseTo(
      1.1 * (Math.sin(0.2) * 100 + Math.cos(0.2) * 50) - 7,
      5,
    );
    expect(measureScale(POSE)).toBeCloseTo(1.1, 5);
    expect(measureTurn(POSE)).toBeCloseTo(0.2, 5);
  });

  test("inverts a pose", () => {
    const moved = applyPose(POSE, { x: 80, y: 40 });
    const back = applyPose(invertPose(POSE), moved);

    expect(back.x).toBeCloseTo(80, 5);
    expect(back.y).toBeCloseTo(40, 5);
  });

  test("places a pose so one point lands on another", () => {
    const placed = placePose(STILL_POSE, { x: 10, y: 20 }, { x: 50, y: 70 });

    expect(placed.x).toBe(40);
    expect(placed.y).toBe(50);
    expect(applyPose(placed, { x: 10, y: 20 })).toEqual({ x: 50, y: 70 });
  });

  test("reports a movement when a probe moves more than the deadband", () => {
    expect(hasPoseMoved(STILL_POSE, STILL_POSE, { x: 100, y: 100 })).toBe(false);
    expect(hasPoseMoved(STILL_POSE, { ...STILL_POSE, x: 0.5 }, { x: 100, y: 100 })).toBe(false);
    expect(hasPoseMoved(STILL_POSE, { ...STILL_POSE, x: 1 }, { x: 100, y: 100 })).toBe(true);
    expect(hasPoseMoved(STILL_POSE, { cosine: 1.03, sine: 0, x: 0, y: 0 }, { x: 0, y: 0 })).toBe(
      true,
    );
  });
});
