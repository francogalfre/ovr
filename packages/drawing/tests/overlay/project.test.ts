import { describe, expect, test } from "bun:test";

import {
  normalizedPointFromVideoPoint,
  projectBox,
  projectPoint,
  videoPointFromNormalizedPoint,
} from "@ovr/drawing/overlay/project";

describe("projectPoint", () => {
  test("maps landscape video into a larger canvas with cover crop", () => {
    const request = {
      videoSize: { width: 1920, height: 1080 },
      canvasSize: { width: 800, height: 600 },
      isMirrored: false,
    };

    const center = projectPoint({ x: 500, y: 500 }, request);
    const topLeft = projectPoint({ x: 0, y: 0 }, request);
    const bottomRight = projectPoint({ x: 1000, y: 1000 }, request);

    expect(center.x).toBeCloseTo(400, 5);
    expect(center.y).toBeCloseTo(300, 5);
    expect(topLeft.x).toBeCloseTo(-133.3333, 3);
    expect(topLeft.y).toBeCloseTo(0, 5);
    expect(bottomRight.x).toBeCloseTo(933.3333, 3);
    expect(bottomRight.y).toBeCloseTo(600, 5);
  });

  test("maps portrait video into a taller canvas with cover crop", () => {
    const request = {
      videoSize: { width: 1080, height: 1920 },
      canvasSize: { width: 600, height: 800 },
      isMirrored: false,
    };

    const center = projectPoint({ x: 500, y: 500 }, request);
    const top = projectPoint({ x: 500, y: 0 }, request);
    const bottom = projectPoint({ x: 500, y: 1000 }, request);

    expect(center.x).toBeCloseTo(300, 5);
    expect(center.y).toBeCloseTo(400, 5);
    expect(top.y).toBeCloseTo(-133.3333, 3);
    expect(bottom.y).toBeCloseTo(933.3333, 3);
  });

  test("mirrors the horizontal coordinate for the front camera", () => {
    const unmirrored = {
      videoSize: { width: 1920, height: 1080 },
      canvasSize: { width: 800, height: 600 },
      isMirrored: false,
    };
    const mirrored = { ...unmirrored, isMirrored: true };

    const leftPoint = projectPoint({ x: 250, y: 500 }, unmirrored);
    const mirroredLeftPoint = projectPoint({ x: 250, y: 500 }, mirrored);
    const centerPoint = projectPoint({ x: 500, y: 500 }, mirrored);

    expect(leftPoint.x).toBeCloseTo(133.3333, 3);
    expect(mirroredLeftPoint.x).toBeCloseTo(666.6667, 3);
    expect(centerPoint.x).toBeCloseTo(400, 5);
    expect(mirroredLeftPoint.y).toBeCloseTo(leftPoint.y, 5);
  });
});

describe("projectBox", () => {
  test("keeps a box that is partly outside the visible area unclamped", () => {
    const request = {
      videoSize: { width: 1920, height: 1080 },
      canvasSize: { width: 800, height: 600 },
      isMirrored: false,
    };

    const box = projectBox({ x: -50, y: 100, width: 200, height: 300 }, request);

    expect(box.x).toBeCloseTo(-186.6667, 3);
    expect(box.y).toBeCloseTo(60, 5);
    expect(box.width).toBeCloseTo(213.3333, 3);
    expect(box.height).toBeCloseTo(180, 5);
  });

  test("mirrors a box and preserves positive width and height", () => {
    const request = {
      videoSize: { width: 1920, height: 1080 },
      canvasSize: { width: 800, height: 600 },
      isMirrored: true,
    };

    const box = projectBox({ x: 100, y: 200, width: 200, height: 300 }, request);

    expect(box.x).toBeCloseTo(613.3333, 3);
    expect(box.y).toBeCloseTo(120, 5);
    expect(box.width).toBeCloseTo(213.3333, 3);
    expect(box.height).toBeCloseTo(180, 5);
  });
});

describe("video point conversion", () => {
  test("round trips between normalized and video pixels", () => {
    const videoSize = { width: 1280, height: 720 };
    const videoPoint = videoPointFromNormalizedPoint({ x: 250, y: 750 }, videoSize);

    expect(videoPoint).toEqual({ x: 320, y: 540 });

    const normalizedPoint = normalizedPointFromVideoPoint(videoPoint, videoSize);

    expect(normalizedPoint.x).toBeCloseTo(250, 5);
    expect(normalizedPoint.y).toBeCloseTo(750, 5);
  });
});
