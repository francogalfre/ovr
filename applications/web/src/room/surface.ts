import type { CanvasPoint, RoomVector, RoomView } from "@ovr/drawing/room/geometry";

import { projectToCanvas, measureDistance } from "@ovr/drawing/room/cast";
import {
  MINIMUM_NEAR_POINT_COUNT,
  MINIMUM_ROOM_POINT_COUNT,
  NEAR_POINT_RADIUS,
  SURFACE_TOLERANCE_RATIO,
} from "@/room/limits";

export function estimateSurfaceHeight(view: RoomView, point: CanvasPoint): number | null {
  const below = view.points.filter((candidate) => candidate[1] < view.position[1]);
  const near = below.filter((candidate) => isNearOnCanvas(view, candidate, point));

  if (near.length >= MINIMUM_NEAR_POINT_COUNT) {
    return findDominantHeight(view, near);
  }

  return below.length >= MINIMUM_ROOM_POINT_COUNT ? findDominantHeight(view, below) : null;
}

function isNearOnCanvas(view: RoomView, candidate: RoomVector, point: CanvasPoint): boolean {
  const projected = projectToCanvas(view, candidate);

  if (projected === null) {
    return false;
  }

  const heightRatio = view.canvasSize.height / view.canvasSize.width;
  const horizontal = projected.horizontal - point.horizontal;
  const vertical = (projected.vertical - point.vertical) * heightRatio;

  return Math.hypot(horizontal, vertical) < NEAR_POINT_RADIUS;
}

function findDominantHeight(view: RoomView, points: readonly RoomVector[]): number {
  let best: number[] = [];

  for (const candidate of points) {
    const tolerance = measureDistance(view.position, candidate) * SURFACE_TOLERANCE_RATIO;
    const level = points
      .map((other) => other[1])
      .filter((height) => Math.abs(height - candidate[1]) < tolerance);

    if (level.length > best.length) {
      best = level;
    }
  }

  return selectMedian(best);
}

function selectMedian(values: readonly number[]): number {
  const sorted = values.toSorted((first, second) => first - second);

  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}
