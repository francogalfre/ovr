import { describe, expect, test } from "bun:test";

import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { buildClusters } from "@/tracking/cluster";
import { createTrackingEngine } from "@/tracking/engine";
import { followCluster } from "@/tracking/follow";
import { applyPose, STILL_POSE } from "@/tracking/pose";
import type { GrayFrame } from "@/tracking/schema";

import { createRingDrawing } from "@tests/overlay/fakes";
import { createNoiseFrame } from "@tests/tracking/fakes";

const WIDTH = 640;

const COVER_HALF_SIZE = 24;

function coverPatch(frame: GrayFrame, center: PixelPoint): GrayFrame {
  const pixels = new Uint8Array(frame.pixels);

  for (
    let y = Math.round(center.y) - COVER_HALF_SIZE;
    y < Math.round(center.y) + COVER_HALF_SIZE;
    y += 1
  ) {
    for (
      let x = Math.round(center.x) - COVER_HALF_SIZE;
      x < Math.round(center.x) + COVER_HALF_SIZE;
      x += 1
    ) {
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

describe("covered patches", () => {
  test("keep the mark when the main patch is covered for longer than the lost grace", () => {
    const clock = { nowInMilliseconds: 0 };
    const engine = createTrackingEngine(() => clock.nowInMilliseconds);
    const reference = createNoiseFrame(0, 0);
    const cluster = createCluster(reference);

    engine.addDrawing(createRingDrawing(), reference);

    const covered = coverPatch(reference, cluster.main.center);
    const updates = Array.from({ length: 20 }, () => {
      clock.nowInMilliseconds += 66.7;

      return engine.processFrame(covered);
    }).flat();

    expect(updates.some((update) => !update.isVisible)).toBe(false);
  });

  test("let another patch lead when the main patch is covered", () => {
    const reference = createNoiseFrame(0, 0);
    const cluster = createCluster(reference);
    const expected = { x: cluster.main.center.x + 6, y: cluster.main.center.y - 4 };
    const moved = createNoiseFrame(6, -4);
    const covered = coverPatch(moved, expected);
    const pose = followCluster({ full: covered, small: null }, cluster);

    expect(pose).not.toBeNull();

    const followed = applyPose(pose ?? STILL_POSE, cluster.main.center);

    expect(Math.abs(followed.x - expected.x)).toBeLessThan(2);
    expect(Math.abs(followed.y - expected.y)).toBeLessThan(2);
  });

  test("never refresh a covered template from its cover and match it again after uncover", () => {
    const reference = createNoiseFrame(0, 0);
    const cluster = createCluster(reference);
    const original = cluster.main.template.pixels.slice();
    const covered = coverPatch(reference, cluster.main.center);

    expect(followCluster({ full: covered, small: null }, cluster)).not.toBeNull();
    expect(cluster.main.template.pixels).toEqual(original);
    expect(followCluster({ full: reference, small: null }, cluster)).not.toBeNull();
  });
});
