import { describe, expect, test } from "bun:test";

import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { buildClusters } from "@ovr/vision/tracking/cluster";
import { followCluster } from "@ovr/vision/tracking/follow";
import { applyPose, STILL_POSE } from "@ovr/vision/tracking/pose";
import type { GrayFrame, GrayPatch } from "@ovr/vision/tracking/schema";

import { createFlatFrame, createNoiseFrame } from "@ovr/vision/tests/tracking/fakes";

const WIDTH = 640;
const HEIGHT = 360;

function paste(frame: GrayFrame, patch: GrayPatch, centerX: number, centerY: number): GrayFrame {
  const pixels = new Uint8Array(frame.pixels);
  const left = centerX - Math.floor(patch.width / 2);
  const top = centerY - Math.floor(patch.height / 2);

  for (let row = 0; row < patch.height; row += 1) {
    for (let column = 0; column < patch.width; column += 1) {
      pixels[(top + row) * WIDTH + left + column] = patch.pixels[row * patch.width + column] ?? 0;
    }
  }

  return { ...frame, pixels };
}

function coverAt(frame: GrayFrame, center: PixelPoint): GrayFrame {
  const pixels = new Uint8Array(frame.pixels);

  for (let y = Math.round(center.y) - 24; y < Math.round(center.y) + 24; y += 1) {
    for (let x = Math.round(center.x) - 24; x < Math.round(center.x) + 24; x += 1) {
      pixels[y * WIDTH + x] = 150;
    }
  }

  return { ...frame, pixels };
}

function createCluster(frame: GrayFrame) {
  const [cluster] = buildClusters(createRingDrawing(), frame);

  if (cluster === undefined) {
    throw new Error("Expected a cluster");
  }

  return cluster;
}

describe("disagreeing patches", () => {
  test("does not move the mark onto a nearby cover or look-alike when patches disagree", () => {
    const reference = createNoiseFrame(0, 0);
    const cluster = createCluster(reference);
    const [detail] = cluster.others;

    if (detail === undefined) {
      throw new Error("Expected a detail patch");
    }

    const base = createFlatFrame(WIDTH, HEIGHT, 120);
    const withMain = paste(
      base,
      cluster.main.template,
      cluster.main.center.x + 2,
      cluster.main.center.y,
    );
    const frame = paste(withMain, detail.template, detail.center.x - 2, detail.center.y);

    expect(followCluster({ full: frame, small: null }, cluster, 0)).toBeNull();
  });

  test("keeps the mark on the object when a cover hides the main patch", () => {
    const reference = createNoiseFrame(0, 0);
    const cluster = createCluster(reference);
    const expected = { x: cluster.main.center.x - 5, y: cluster.main.center.y + 2 };
    const frame = coverAt(createNoiseFrame(-5, 2), expected);
    const pose = followCluster({ full: frame, small: null }, cluster, 0);

    expect(pose).not.toBeNull();

    const followed = applyPose(pose ?? STILL_POSE, cluster.main.center);

    expect(Math.abs(followed.x - expected.x)).toBeLessThan(2);
    expect(Math.abs(followed.y - expected.y)).toBeLessThan(2);
  });
});
