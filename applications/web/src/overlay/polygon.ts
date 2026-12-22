import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

export function listAnchorPoints(points: readonly NormalizedPoint[]): NormalizedPoint[] {
  const center = computeBoundsCenter(points);
  const extremes = listExtremePoints(points);
  const inner = extremes.map((point) => ({
    x: (point.x + center.x) / 2,
    y: (point.y + center.y) / 2,
  }));

  return [center, ...inner, ...extremes];
}

function listExtremePoints(points: readonly NormalizedPoint[]): NormalizedPoint[] {
  const byHorizontal = points.toSorted((first, second) => first.x - second.x);
  const byVertical = points.toSorted((first, second) => first.y - second.y);

  return [byVertical[0], byHorizontal[0], byVertical.at(-1), byHorizontal.at(-1)].filter(
    (point) => point !== undefined,
  );
}

export function computeBoundsCenter(points: readonly NormalizedPoint[]): NormalizedPoint {
  const horizontal = points.map((point) => point.x);
  const vertical = points.map((point) => point.y);

  return {
    x: (Math.min(...horizontal) + Math.max(...horizontal)) / 2,
    y: (Math.min(...vertical) + Math.max(...vertical)) / 2,
  };
}

export function movePointsTo(
  points: readonly NormalizedPoint[],
  center: NormalizedPoint,
): NormalizedPoint[] {
  const current = computeBoundsCenter(points);

  return points.map((point) => ({
    x: point.x + center.x - current.x,
    y: point.y + center.y - current.y,
  }));
}
