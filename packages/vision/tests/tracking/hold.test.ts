import { describe, expect, test } from "bun:test";

import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { buildClusters } from "@ovr/vision/tracking/cluster";
import { createTrackingEngine } from "@ovr/vision/tracking/engine";
import { followCluster } from "@ovr/vision/tracking/follow";
import { extractGrayPatch } from "@ovr/vision/tracking/match";
import { applyPose, STILL_POSE } from "@ovr/vision/tracking/pose";
import type { GrayFrame, PatchCluster } from "@ovr/vision/tracking/schema";

import { createNoiseFrame } from "@ovr/vision/tests/tracking/fakes";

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

function coverDetails(frame: GrayFrame, cluster: PatchCluster): GrayFrame {
  const pixels = new Uint8Array(frame.pixels.length).fill(150);
  const half = 24;
  const left = Math.round(cluster.main.center.x) - half;
  const top = Math.round(cluster.main.center.y) - half;

  for (let y = top; y < top + half * 2; y += 1) {
    for (let x = left; x < left + half * 2; x += 1) {
      pixels[y * WIDTH + x] = frame.pixels[y * WIDTH + x] ?? 0;
    }
  }

  return { ...frame, pixels };
}

function blendMain(frame: GrayFrame, cluster: PatchCluster, mix: number): GrayFrame {
  const pixels = new Uint8Array(frame.pixels.length).fill(150);
  const other = extractGrayPatch(createNoiseFrame(173, 91), cluster.main.center, 48);
  const template = cluster.main.template;
  const left = Math.round(cluster.main.center.x) - 24;
  const top = Math.round(cluster.main.center.y) - 24;

  if (other === null) {
    throw new Error("Expected another patch");
  }

  for (let y = 0; y < template.height; y += 1) {
    for (let x = 0; x < template.width; x += 1) {
      const index = y * template.width + x;
      const value =
        128 +
        mix * ((template.pixels[index] ?? 0) - 128) +
        (1 - mix) * ((other.pixels[index] ?? 0) - 128);

      pixels[(top + y) * WIDTH + left + x] = Math.round(value);
    }
  }

  return { ...frame, pixels };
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
    const pose = followCluster({ full: covered, small: null }, cluster, 0);

    expect(pose).not.toBeNull();

    const followed = applyPose(pose ?? STILL_POSE, cluster.main.center);

    expect(Math.abs(followed.x - expected.x)).toBeLessThan(2);
    expect(Math.abs(followed.y - expected.y)).toBeLessThan(2);
  });

  test("keeps the mark from the main patch alone when its details are covered", () => {
    const reference = createNoiseFrame(0, 0);
    const cluster = createCluster(reference);
    const center = cluster.main.center;
    const cosine = 0.999;
    const sine = 0.01;
    const previous = {
      cosine,
      sine,
      x: center.x - (cosine * center.x - sine * center.y),
      y: center.y - (sine * center.x + cosine * center.y),
    };

    cluster.pose = previous;
    cluster.reportedPose = previous;
    const frame = coverDetails(reference, cluster);
    const pose = followCluster({ full: frame, small: null }, cluster, 0);

    expect(pose).not.toBeNull();
    expect(pose?.cosine).toBe(previous.cosine);
    expect(pose?.sine).toBe(previous.sine);

    const followed = applyPose(pose ?? STILL_POSE, center);

    expect(Math.abs(followed.x - center.x)).toBeLessThan(2);
    expect(Math.abs(followed.y - center.y)).toBeLessThan(2);
  });

  test("does not keep the mark from a main match at 0.85 confidence alone", () => {
    const reference = createNoiseFrame(0, 0);
    const cluster = createCluster(reference);
    const frame = blendMain(reference, cluster, 0.625);

    expect(followCluster({ full: frame, small: null }, cluster, 0)).toBeNull();
  });

  test("never refresh a covered template from its cover and match it again after uncover", () => {
    const reference = createNoiseFrame(0, 0);
    const cluster = createCluster(reference);
    const original = cluster.main.template.pixels.slice();
    const covered = coverPatch(reference, cluster.main.center);

    expect(followCluster({ full: covered, small: null }, cluster, 0)).not.toBeNull();
    expect(cluster.main.template.pixels).toEqual(original);
    expect(followCluster({ full: reference, small: null }, cluster, 0)).not.toBeNull();
  });
});
