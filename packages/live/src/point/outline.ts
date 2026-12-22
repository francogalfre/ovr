import { MINIMUM_OUTLINE_POINT_COUNT } from "@ovr/contracts/point/limits";
import type { Box, Coordinates } from "@ovr/contracts/point/schema";
import { isSelfCrossing } from "@ovr/live/point/crossing";
import { FRAME_AREA, MAXIMUM_OUTLINE_COVERAGE, MINIMUM_OUTLINE_AREA } from "@ovr/live/point/limits";

export function keepUsableOutline(
  points: readonly Coordinates[],
  target: Coordinates,
): Coordinates[] | null {
  const distinct = dropRepeatedPoints(points);

  if (distinct.length < MINIMUM_OUTLINE_POINT_COUNT) {
    return null;
  }

  const bounds = measureBounds(distinct);

  if (isNearlyWholeFrame(bounds) || !isInsideBounds(target, bounds)) {
    return null;
  }

  if (measurePolygonArea(distinct) < MINIMUM_OUTLINE_AREA) {
    return null;
  }

  return isSelfCrossing(distinct) ? null : distinct;
}

function dropRepeatedPoints(points: readonly Coordinates[]): Coordinates[] {
  return points.filter(([y, x], index) => {
    const [nextY, nextX] = points[(index + 1) % points.length] ?? [];

    return y !== nextY || x !== nextX;
  });
}

function measurePolygonArea(points: readonly Coordinates[]): number {
  const doubled = points.reduce((sum, [y, x], index) => {
    const [nextY, nextX] = points[(index + 1) % points.length] ?? [y, x];

    return sum + x * nextY - nextX * y;
  }, 0);

  return Math.abs(doubled) / 2;
}

function measureBounds(points: readonly Coordinates[]): Box {
  const vertical = points.map(([y]) => y);
  const horizontal = points.map(([, x]) => x);

  return [
    Math.min(...vertical),
    Math.min(...horizontal),
    Math.max(...vertical),
    Math.max(...horizontal),
  ];
}

function isNearlyWholeFrame([top, left, bottom, right]: Box): boolean {
  return (bottom - top) * (right - left) > FRAME_AREA * MAXIMUM_OUTLINE_COVERAGE;
}

function isInsideBounds([y, x]: Coordinates, [top, left, bottom, right]: Box): boolean {
  return y >= top && y <= bottom && x >= left && x <= right;
}
