import { describe, expect, test } from "bun:test";

import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

import { buildClusters } from "@ovr/vision/tracking/cluster";
import { MAXIMUM_DETAIL_PATCH_COUNT } from "@ovr/vision/tracking/limits";
import { STILL_POSE } from "@ovr/vision/tracking/pose";

import { createFlatFrame, createTexturedFrame } from "@ovr/vision/tests/tracking/fakes";

const FRAME = createTexturedFrame({
  width: 160,
  height: 120,
  offsetX: 0,
  offsetY: 0,
  seed: 1,
});

describe("buildClusters", () => {
  test("builds one cluster with an anchor patch and detail patches", () => {
    const clusters = buildClusters(createRingDrawing(), FRAME);

    expect(clusters).toHaveLength(1);

    const [cluster] = clusters;

    expect(cluster).toMatchObject({
      role: "center",
      target: { x: 80, y: 60 },
      pose: STILL_POSE,
      reportedPose: STILL_POSE,
    });
    expect(cluster?.main).toMatchObject({
      center: { x: 80, y: 60 },
      warpedBy: STILL_POSE,
    });
    expect(cluster?.main.template.width).toBeGreaterThan(0);
    expect(cluster?.others.length).toBeGreaterThan(0);
    expect(cluster?.others.length).toBeLessThanOrEqual(MAXIMUM_DETAIL_PATCH_COUNT);
    expect(cluster?.others.every((patch) => patch.source.pixels.length > 0)).toBe(true);
  });

  test("builds nothing over a flat surface", () => {
    expect(buildClusters(createRingDrawing(), createFlatFrame(160, 120, 120))).toEqual([]);
  });
});
