import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { blurPatch } from "@ovr/vision/tracking/blur";
import {
  TRACKING_BLUR_LENGTH_IN_PIXELS,
  TRACKING_DETAIL_SEARCH_RADIUS_IN_PIXELS,
  TRACKING_MINIMUM_CONFIDENCE,
  TRACKING_NEAR_SEARCH_CONFIDENCE,
  TRACKING_NEAR_SEARCH_RADIUS_IN_PIXELS,
  TRACKING_SEARCH_RADIUS_IN_PIXELS,
} from "@ovr/vision/tracking/limits";
import { locateAnywhere } from "@ovr/vision/tracking/locate";
import { findGrayPatchInFrame } from "@ovr/vision/tracking/match";
import { applyPose } from "@ovr/vision/tracking/pose";
import { refinePeak } from "@ovr/vision/tracking/refine";
import type {
  GrayPatch,
  PatchCluster,
  PatchObservation,
  PatchSearch,
  PatchTemplateFor,
  SearchFrames,
  TrackedPatch,
} from "@ovr/vision/tracking/schema";

function matchObservation(search: PatchSearch): PatchObservation | null {
  const { frames, patch, template, expected, radius, minimumConfidence } = search;
  const match = findGrayPatchInFrame(frames.full, template, expected, radius);

  if (match.confidence < minimumConfidence) {
    return null;
  }

  return {
    patch,
    pair: { from: patch.center, to: refinePeak(frames.full, template, match.center) },
    isWide: false,
    confidence: match.confidence,
  };
}

function wideObservation(
  frames: SearchFrames,
  cluster: PatchCluster,
  template: GrayPatch,
  point: PixelPoint,
): PatchObservation | null {
  const center = locateAnywhere(frames, {
    role: cluster.role,
    patch: template,
    center: point,
    offset: { x: 0, y: 0 },
  });

  return center === null
    ? null
    : {
        patch: cluster.main,
        pair: { from: cluster.main.center, to: refinePeak(frames.full, template, center) },
        isWide: true,
        confidence: 1,
      };
}

function locateMain(
  frames: SearchFrames,
  cluster: PatchCluster,
  template: GrayPatch,
  expected: PixelPoint,
): PatchObservation | null {
  const point = { x: Math.round(expected.x), y: Math.round(expected.y) };
  const near = matchObservation({
    frames,
    patch: cluster.main,
    template,
    expected: point,
    radius: TRACKING_NEAR_SEARCH_RADIUS_IN_PIXELS,
    minimumConfidence: TRACKING_NEAR_SEARCH_CONFIDENCE,
  });

  if (near !== null) {
    return near;
  }

  const local = matchObservation({
    frames,
    patch: cluster.main,
    template,
    expected: point,
    radius: TRACKING_SEARCH_RADIUS_IN_PIXELS,
    minimumConfidence: TRACKING_MINIMUM_CONFIDENCE,
  });

  return local ?? wideObservation(frames, cluster, template, point);
}

function shiftFor(pose: PatchCluster["pose"], anchor: PatchObservation): PixelPoint {
  const predicted = applyPose(pose, anchor.patch.center);

  return { x: anchor.pair.to.x - predicted.x, y: anchor.pair.to.y - predicted.y };
}

function collectAround(
  frames: SearchFrames,
  cluster: PatchCluster,
  pose: PatchCluster["pose"],
  anchor: PatchObservation,
  templateFor: PatchTemplateFor,
): PatchObservation[] {
  const shift = shiftFor(pose, anchor);
  const others = [cluster.main, ...cluster.others].filter((patch) => patch !== anchor.patch);
  const found = others.flatMap((patch) => {
    const expected = applyPose(pose, patch.center);
    const candidate = matchObservation({
      frames,
      patch,
      template: templateFor(patch),
      expected: { x: expected.x + shift.x, y: expected.y + shift.y },
      radius: TRACKING_DETAIL_SEARCH_RADIUS_IN_PIXELS,
      minimumConfidence: TRACKING_MINIMUM_CONFIDENCE,
    });

    return candidate === null ? [] : [candidate];
  });

  return [anchor, ...found];
}

function findLeader(
  frames: SearchFrames,
  cluster: PatchCluster,
  templateFor: PatchTemplateFor,
): PatchObservation | null {
  const candidates = cluster.others.flatMap((patch) => {
    const candidate = matchObservation({
      frames,
      patch,
      template: templateFor(patch),
      expected: applyPose(cluster.pose, patch.center),
      radius: TRACKING_DETAIL_SEARCH_RADIUS_IN_PIXELS,
      minimumConfidence: TRACKING_MINIMUM_CONFIDENCE,
    });

    return candidate === null ? [] : [candidate];
  });

  return candidates.toSorted((first, second) => second.confidence - first.confidence)[0] ?? null;
}

export function locateAnchor(
  frames: SearchFrames,
  cluster: PatchCluster,
  templateFor: PatchTemplateFor,
): PatchObservation[] | null {
  const expected = applyPose(cluster.pose, cluster.main.center);
  const main = locateMain(frames, cluster, templateFor(cluster.main), expected);

  if (main !== null && !main.isWide) {
    const collected = collectAround(frames, cluster, cluster.pose, main, templateFor);

    if (collected.length > 1) {
      return collected;
    }
  }

  const leader = findLeader(frames, cluster, templateFor);

  if (leader !== null) {
    const collected = collectAround(frames, cluster, cluster.pose, leader, templateFor);

    if (collected.length > 1 || main === null) {
      return collected;
    }
  }

  if (main !== null && main.isWide) {
    return collectAround(frames, cluster, cluster.pose, main, templateFor);
  }

  return main === null ? null : [main];
}

export function blurredTemplate(angleInRadians: number): PatchTemplateFor {
  return (patch: TrackedPatch): GrayPatch =>
    blurPatch(patch.template, angleInRadians, TRACKING_BLUR_LENGTH_IN_PIXELS);
}
