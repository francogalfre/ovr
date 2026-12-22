import { MINIMUM_OUTLINE_POINT_COUNT } from "@ovr/contracts/point/limits";
import type { Coordinates } from "@ovr/contracts/point/schema";
import { isSelfCrossing } from "@ovr/live/point/crossing";
import { FRAME_AREA, MAXIMUM_OUTLINE_COVERAGE, MINIMUM_OUTLINE_AREA } from "@ovr/live/point/limits";

export function keepUsableOutline(points: readonly Coordinates[]): Coordinates[] | null {
  const distinct = dropRepeatedPoints(points);

  if (distinct.length < MINIMUM_OUTLINE_POINT_COUNT) {
    return null;
  }

  if (measurePolygonArea(distinct) < MINIMUM_OUTLINE_AREA || isNearlyWholeFrame(distinct)) {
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

function isNearlyWholeFrame(points: readonly Coordinates[]): boolean {
  const vertical = points.map(([y]) => y);
  const horizontal = points.map(([, x]) => x);
  const height = Math.max(...vertical) - Math.min(...vertical);
  const width = Math.max(...horizontal) - Math.min(...horizontal);

  return width * height > FRAME_AREA * MAXIMUM_OUTLINE_COVERAGE;
}
