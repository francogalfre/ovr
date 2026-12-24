import { describe, expect, test } from "bun:test";

import type { BoxDrawing, OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import { createBoxDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { buildClusters } from "@ovr/vision/tracking/cluster";
import { createTrackingEngine } from "@ovr/vision/tracking/engine";
import { followCluster } from "@ovr/vision/tracking/follow";
import { applyPose, STILL_POSE } from "@ovr/vision/tracking/pose";
import type { GrayFrame, GrayPatch, PatchCluster } from "@ovr/vision/tracking/schema";

import {
  createFlatFrame,
  createMovedNoiseFrame,
  createNoiseFrame,
  createSteppingClock,
  createTexturedFrame,
} from "@ovr/vision/tests/tracking/fakes";

const OUTLINE: OutlineDrawing = {
  id: "outline-1",
  kind: "outline",
  style: "normal",
  target: "mug",
  points: [
    { x: 250, y: 250 },
    { x: 750, y: 250 },
    { x: 750, y: 750 },
    { x: 250, y: 750 },
  ],
};

function pastePatch(frame: GrayFrame, patch: GrayPatch, center: PixelPoint): GrayFrame {
  const pixels = new Uint8Array(frame.pixels);
  const left = center.x - Math.floor(patch.width / 2);
  const top = center.y - Math.floor(patch.height / 2);

  for (let row = 0; row < patch.height; row += 1) {
    for (let column = 0; column < patch.width; column += 1) {
      const destination = (top + row) * frame.width + left + column;

      pixels[destination] = patch.pixels[row * patch.width + column] ?? 0;
    }
  }

  return { ...frame, pixels };
}

function shiftFrame(frame: GrayFrame, offsetX: number, offsetY: number): GrayFrame {
  const pixels = new Uint8Array(frame.width * frame.height).fill(120);

  for (let y = 0; y < frame.height; y += 1) {
    const sourceY = y - offsetY;

    if (sourceY < 0 || sourceY >= frame.height) {
      continue;
    }

    for (let x = 0; x < frame.width; x += 1) {
      const sourceX = x - offsetX;

      if (sourceX < 0 || sourceX >= frame.width) {
        continue;
      }

      pixels[y * frame.width + x] = frame.pixels[sourceY * frame.width + sourceX] ?? 0;
    }
  }

  return { ...frame, pixels };
}

function createLookalikeFrame(cluster: PatchCluster): GrayFrame {
  const empty = createFlatFrame(160, 120, 120);

  return pastePatch(empty, cluster.main.template, { x: 40, y: 60 });
}

describe("whole frame matches", () => {
  test("rejects a look-alike frame that holds only the main patch", () => {
    const frame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 0,
      offsetY: 0,
      seed: 1,
    });
    const [cluster] = buildClusters(OUTLINE, frame);

    if (cluster === undefined) {
      throw new Error("Expected a cluster");
    }

    expect(cluster.others.length).toBeGreaterThan(0);

    const lookalike = createLookalikeFrame(cluster);

    expect(followCluster({ full: lookalike, small: null }, cluster, 0)).toBeNull();
  });

  test("keeps the old rule for a mark with a single usable patch", () => {
    const frame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 0,
      offsetY: 0,
      seed: 1,
    });
    const [cluster] = buildClusters(OUTLINE, frame);

    if (cluster === undefined) {
      throw new Error("Expected a cluster");
    }

    const single: PatchCluster = { ...cluster, others: [] };
    const pose = followCluster({ full: createLookalikeFrame(cluster), small: null }, single, 0);

    expect(pose).not.toBeNull();
    expect(applyPose(pose ?? STILL_POSE, cluster.main.center).x).toBeLessThan(60);
  });

  test("hides after a look-alike frame and comes back on the real object", () => {
    const frame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 0,
      offsetY: 0,
      seed: 1,
    });
    const engine = createTrackingEngine(createSteppingClock(250));
    const [cluster] = buildClusters(OUTLINE, frame);

    if (cluster === undefined) {
      throw new Error("Expected a cluster");
    }

    engine.addDrawing(OUTLINE, frame);

    const lookalike = createLookalikeFrame(cluster);
    const updates = Array.from({ length: 4 }).flatMap(() => engine.processFrame(lookalike));

    expect(updates.at(-1)?.isVisible).toBe(false);

    const [returned] = engine.processFrame(frame);

    expect(returned?.isVisible).toBe(true);
  });

  test("comes back at the right scale after leaving the view", () => {
    const frame = createNoiseFrame(0, 0);
    const engine = createTrackingEngine(createSteppingClock(250));
    const drawing: BoxDrawing = {
      ...createBoxDrawing(),
      box: { x: 300, y: 300, width: 200, height: 150 },
    };

    engine.addDrawing(drawing, frame);

    let movedWidth = drawing.box.width;

    for (let step = 1; step <= 10; step += 1) {
      const stepFrame = createMovedNoiseFrame({
        scale: 1 + (0.2 * step) / 10,
        turnInRadians: 0,
      });
      const [moved] = engine.processFrame(stepFrame);

      if (moved?.drawing.kind === "box") {
        movedWidth = moved.drawing.box.width;
      }
    }

    expect(movedWidth / drawing.box.width).toBeCloseTo(1.2, 1);

    const zoomed = createMovedNoiseFrame({ scale: 1.2, turnInRadians: 0 });
    const hidden = Array.from({ length: 4 }).flatMap(() =>
      engine.processFrame(createFlatFrame(640, 360, 120)),
    );

    expect(hidden.at(-1)?.isVisible).toBe(false);

    const [returned] = engine.processFrame(shiftFrame(zoomed, 120, -30));

    expect(returned?.isVisible).toBe(true);

    if (returned?.drawing.kind !== "box") {
      throw new Error("Expected a box");
    }

    expect(returned.drawing.box.width / drawing.box.width).toBeCloseTo(1.2, 1);
  });
});
