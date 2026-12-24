import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import { videoPointFromNormalizedPoint } from "@ovr/drawing/overlay/project";

import {
  DETAIL_GRID_SIDE,
  DETAIL_NEIGHBORHOOD_SIDE_IN_PIXELS,
  DETAIL_PATCH_SPACING_RATIO,
  MAXIMUM_DETAIL_PATCH_COUNT,
  TRACKING_DETAIL_PATCH_SIZE_IN_PIXELS,
} from "@ovr/vision/tracking/limits";
import { extractGrayPatch } from "@ovr/vision/tracking/match";
import type { GrayFrame, PatchExtent } from "@ovr/vision/tracking/schema";
import { isPatchTrackable, measureCornerStrength } from "@ovr/vision/tracking/texture";

function findExtent(drawing: Drawing, target: PixelPoint, frame: PixelSize): PatchExtent {
  if (drawing.kind === "outline") {
    const ring = drawing.points.map((point) => videoPointFromNormalizedPoint(point, frame));
    const xs = ring.map((point) => point.x);
    const ys = ring.map((point) => point.y);

    return {
      ring,
      left: Math.min(...xs),
      top: Math.min(...ys),
      right: Math.max(...xs),
      bottom: Math.max(...ys),
    };
  }

  if (drawing.kind === "box") {
    const { x, y, width, height } = drawing.box;
    const start = videoPointFromNormalizedPoint({ x, y }, frame);
    const end = videoPointFromNormalizedPoint({ x: x + width, y: y + height }, frame);

    return { ring: null, left: start.x, top: start.y, right: end.x, bottom: end.y };
  }

  const reach = DETAIL_NEIGHBORHOOD_SIDE_IN_PIXELS / 2;

  return {
    ring: null,
    left: target.x - reach,
    top: target.y - reach,
    right: target.x + reach,
    bottom: target.y + reach,
  };
}

function isInsideRing(ring: readonly PixelPoint[], { x, y }: PixelPoint): boolean {
  let isInside = false;

  for (const [index, from] of ring.entries()) {
    const to = ring[(index + 1) % ring.length] ?? from;

    if (
      from.y > y !== to.y > y &&
      x < from.x + ((y - from.y) * (to.x - from.x)) / (to.y - from.y)
    ) {
      isInside = !isInside;
    }
  }

  return isInside;
}

function listCandidates(extent: PatchExtent, frame: GrayFrame): PixelPoint[] {
  const half = TRACKING_DETAIL_PATCH_SIZE_IN_PIXELS / 2;
  const cells = Array.from({ length: DETAIL_GRID_SIDE ** 2 }, (_value, cell) => ({
    x: ((cell % DETAIL_GRID_SIDE) + 0.5) / DETAIL_GRID_SIDE,
    y: (Math.floor(cell / DETAIL_GRID_SIDE) + 0.5) / DETAIL_GRID_SIDE,
  }));

  return cells.flatMap((cell) => {
    const point = {
      x: extent.left + (extent.right - extent.left) * cell.x,
      y: extent.top + (extent.bottom - extent.top) * cell.y,
    };
    const isOnObject = extent.ring === null || isInsideRing(extent.ring, point);
    const center = {
      x: Math.round(Math.min(Math.max(point.x, half), frame.width - half)),
      y: Math.round(Math.min(Math.max(point.y, half), frame.height - half)),
    };

    return isOnObject ? [center] : [];
  });
}

function scoreCandidate(frame: GrayFrame, center: PixelPoint): number {
  const patch = extractGrayPatch(frame, center, TRACKING_DETAIL_PATCH_SIZE_IN_PIXELS);

  return patch === null || !isPatchTrackable(patch) ? 0 : measureCornerStrength(patch);
}

export function pickDetailSpots(
  drawing: Drawing,
  target: PixelPoint,
  anchor: PixelPoint,
  frame: GrayFrame,
): PixelPoint[] {
  if (drawing.kind === "figure" || drawing.kind === "diagram") {
    return [];
  }

  const spacing = TRACKING_DETAIL_PATCH_SIZE_IN_PIXELS * DETAIL_PATCH_SPACING_RATIO;
  const ranked = listCandidates(findExtent(drawing, target, frame), frame)
    .map((center) => ({ center, strength: scoreCandidate(frame, center) }))
    .filter(({ strength }) => strength > 0)
    .toSorted((first, second) => second.strength - first.strength);
  const picked = [anchor];

  for (const { center } of ranked) {
    const isApart = picked.every(
      (other) => Math.hypot(other.x - center.x, other.y - center.y) >= spacing,
    );

    if (isApart && picked.length <= MAXIMUM_DETAIL_PATCH_COUNT) {
      picked.push(center);
    }
  }

  return picked.slice(1);
}
