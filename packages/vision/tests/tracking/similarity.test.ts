import { describe, expect, test } from "bun:test";

import {
  applyPose,
  invertPose,
  measureScale,
  measureTurn,
  STILL_POSE,
} from "@ovr/vision/tracking/pose";
import type { PointPair, Pose } from "@ovr/vision/tracking/schema";
import { fitPose } from "@ovr/vision/tracking/similarity";

const MOVE: Pose = { cosine: 1.08 * Math.cos(0.1), sine: 1.08 * Math.sin(0.1), x: -20, y: 6 };

const SPOTS = [
  { x: 300, y: 180 },
  { x: 260, y: 150 },
  { x: 340, y: 150 },
  { x: 260, y: 220 },
  { x: 340, y: 220 },
];

function pairUnder(pose: Pose): PointPair[] {
  return SPOTS.map((from) => ({ from, to: applyPose(pose, from) }));
}

describe("fitting a pose", () => {
  test("recovers translation, scale and rotation", () => {
    const pose = fitPose(pairUnder(MOVE), STILL_POSE);

    expect(measureScale(pose)).toBeCloseTo(1.08, 3);
    expect(measureTurn(pose)).toBeCloseTo(0.1, 3);
    expect(pose.x).toBeCloseTo(MOVE.x, 2);
  });

  test("rejects patches that matched the wrong place", () => {
    const pairs = pairUnder(MOVE).map((pair, index) =>
      index === 2 ? { from: pair.from, to: { x: 40, y: 40 } } : pair,
    );

    expect(measureScale(fitPose(pairs, STILL_POSE))).toBeCloseTo(1.08, 3);
  });

  test("never lets a still background outvote the patch under the mark", () => {
    const pairs = SPOTS.map((from, index) => ({
      from,
      to: index === 0 ? { x: from.x + 30, y: from.y } : from,
    }));
    const pose = fitPose(pairs, STILL_POSE);

    expect(applyPose(pose, { x: 300, y: 180 }).x).toBeCloseTo(330, 5);
    expect(measureScale(pose)).toBe(1);
  });

  test("only translates when there are too few patches", () => {
    const pose = fitPose(pairUnder(MOVE).slice(0, 2), STILL_POSE);

    expect(measureScale(pose)).toBe(1);
    expect(measureTurn(pose)).toBe(0);
    expect(applyPose(pose, { x: 300, y: 180 })).toEqual(applyPose(MOVE, { x: 300, y: 180 }));
  });

  test("inverts a pose", () => {
    const back = applyPose(invertPose(MOVE), applyPose(MOVE, { x: 100, y: 50 }));

    expect(back.x).toBeCloseTo(100, 6);
    expect(back.y).toBeCloseTo(50, 6);
  });
});
