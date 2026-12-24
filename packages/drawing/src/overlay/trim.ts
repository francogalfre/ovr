import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import type { HeadedPolyline } from "@ovr/drawing/overlay/schema";

export function stepToward(from: PixelPoint, to: PixelPoint, distance: number): PixelPoint {
  const length = Math.hypot(to.x - from.x, to.y - from.y);

  return {
    x: from.x + ((to.x - from.x) / length) * distance,
    y: from.y + ((to.y - from.y) / length) * distance,
  };
}

export function trimForHead(points: readonly PixelPoint[], headLength: number): HeadedPolyline {
  const tip = points.at(-1);
  const isApart = (point: PixelPoint): boolean =>
    tip !== undefined && Math.hypot(tip.x - point.x, tip.y - point.y) > headLength;
  const lastKeptIndex = points.findLastIndex(isApart);
  const toward = points[lastKeptIndex] ?? points.findLast((point) => point !== tip);

  if (tip === undefined || toward === undefined || (toward.x === tip.x && toward.y === tip.y)) {
    return { points, head: null };
  }

  const base = stepToward(tip, toward, headLength);
  const kept = points.slice(0, lastKeptIndex + 1);

  return { points: kept.length === 0 ? [] : [...kept, base], head: { tip, base } };
}
