import { describe, expect, test } from "bun:test";

import { buildClusters } from "@/tracking/cluster";
import { MAXIMUM_DETAIL_PATCH_COUNT } from "@/tracking/limits";
import { STILL_POSE } from "@/tracking/pose";

import { createRingDrawing } from "@tests/overlay/fakes";
import { createFlatFrame, createTexturedFrame } from "@tests/tracking/fakes";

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
