import { describe, expect, test } from "bun:test";

import {
  TRACKING_MINIMUM_CONFIDENCE,
  TRACKING_PATCH_SIZE_IN_PIXELS,
  TRACKING_SEARCH_RADIUS_IN_PIXELS,
} from "@ovr/vision/tracking/limits";
import {
  extractGrayPatch,
  findGrayPatchInFrame,
  isTrackingMatchConfident,
} from "@ovr/vision/tracking/match";

import { createFlatFrame, createTexturedFrame } from "@ovr/vision/tests/tracking/fakes";

describe("extractGrayPatch", () => {
  test("extracts a square patch around a center point", () => {
    const frame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 0,
      offsetY: 0,
      seed: 1,
    });

    const patch = extractGrayPatch(frame, { x: 80, y: 60 }, TRACKING_PATCH_SIZE_IN_PIXELS);

    expect(patch).not.toBeNull();
    expect(patch?.width).toBe(TRACKING_PATCH_SIZE_IN_PIXELS);
    expect(patch?.height).toBe(TRACKING_PATCH_SIZE_IN_PIXELS);
    expect(patch?.pixels).toHaveLength(
      TRACKING_PATCH_SIZE_IN_PIXELS * TRACKING_PATCH_SIZE_IN_PIXELS,
    );
  });

  test("returns null when the patch would leave the frame", () => {
    const frame = createFlatFrame(100, 100, 120);

    expect(extractGrayPatch(frame, { x: 10, y: 10 }, TRACKING_PATCH_SIZE_IN_PIXELS)).toBeNull();
  });
});

describe("findGrayPatchInFrame", () => {
  test("finds a patch shifted by a known number of pixels within one pixel", () => {
    const originalFrame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 0,
      offsetY: 0,
      seed: 1,
    });
    const shiftedFrame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 6,
      offsetY: -5,
      seed: 1,
    });
    const patch = extractGrayPatch(originalFrame, { x: 80, y: 60 }, TRACKING_PATCH_SIZE_IN_PIXELS);

    if (patch === null) {
      throw new Error("Expected a patch");
    }

    const match = findGrayPatchInFrame(
      shiftedFrame,
      patch,
      { x: 80, y: 60 },
      TRACKING_SEARCH_RADIUS_IN_PIXELS,
    );

    expect(Math.abs(match.center.x - 86)).toBeLessThanOrEqual(1);
    expect(Math.abs(match.center.y - 55)).toBeLessThanOrEqual(1);
    expect(match.confidence).toBeGreaterThanOrEqual(TRACKING_MINIMUM_CONFIDENCE);
    expect(isTrackingMatchConfident(match.confidence)).toBe(true);
  });

  test("drops below the threshold when the patch is missing", () => {
    const originalFrame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 0,
      offsetY: 0,
      seed: 1,
    });
    const missingFrame = createFlatFrame(160, 120, 120);
    const patch = extractGrayPatch(originalFrame, { x: 80, y: 60 }, TRACKING_PATCH_SIZE_IN_PIXELS);

    if (patch === null) {
      throw new Error("Expected a patch");
    }

    const match = findGrayPatchInFrame(
      missingFrame,
      patch,
      { x: 80, y: 60 },
      TRACKING_SEARCH_RADIUS_IN_PIXELS,
    );

    expect(match.confidence).toBeLessThan(TRACKING_MINIMUM_CONFIDENCE);
    expect(isTrackingMatchConfident(match.confidence)).toBe(false);
  });

  test("drops below the threshold on a different texture", () => {
    const originalFrame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 0,
      offsetY: 0,
      seed: 1,
    });
    const otherFrame = createTexturedFrame({
      width: 160,
      height: 120,
      offsetX: 0,
      offsetY: 0,
      seed: 7,
    });
    const patch = extractGrayPatch(originalFrame, { x: 80, y: 60 }, TRACKING_PATCH_SIZE_IN_PIXELS);

    if (patch === null) {
      throw new Error("Expected a patch");
    }

    const match = findGrayPatchInFrame(
      otherFrame,
      patch,
      { x: 80, y: 60 },
      TRACKING_SEARCH_RADIUS_IN_PIXELS,
    );

    expect(match.confidence).toBeLessThan(TRACKING_MINIMUM_CONFIDENCE);
  });
});
