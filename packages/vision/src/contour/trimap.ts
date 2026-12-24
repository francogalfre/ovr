import { MINIMUM_BAND_IN_PIXELS } from "@ovr/vision/contour/limits";
import type { Position } from "@ovr/vision/contour/schema";

export const UNKNOWN = 0;

export const CERTAIN_INSIDE = 1;

export const CERTAIN_OUTSIDE = 2;

function isInsideRing(ring: readonly Position[], x: number, y: number): boolean {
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

function measureSideDistance(from: Position, to: Position, x: number, y: number): number {
  const acrossX = to.x - from.x;
  const acrossY = to.y - from.y;
  const length = acrossX ** 2 + acrossY ** 2 || 1;
  const along = Math.min(
    1,
    Math.max(0, ((x - from.x) * acrossX + (y - from.y) * acrossY) / length),
  );

  return Math.hypot(x - from.x - acrossX * along, y - from.y - acrossY * along);
}

function isNearRing(ring: readonly Position[], x: number, y: number, reach: number): boolean {
  return ring.some(
    (from, index) =>
      measureSideDistance(from, ring[(index + 1) % ring.length] ?? from, x, y) < reach,
  );
}

export function buildTrimap(
  ring: readonly Position[],
  width: number,
  height: number,
  bandRatio: number,
): Uint8Array {
  const xs = ring.map((corner) => corner.x);
  const ys = ring.map((corner) => corner.y);
  const side = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const reach = bandRatio === 0 ? 0 : Math.max(MINIMUM_BAND_IN_PIXELS, side * bandRatio);

  return new Uint8Array(width * height).map((_value, pixel) => {
    const x = (pixel % width) + 0.5;
    const y = Math.floor(pixel / width) + 0.5;

    if (isNearRing(ring, x, y, reach)) {
      return UNKNOWN;
    }

    return isInsideRing(ring, x, y) ? CERTAIN_INSIDE : CERTAIN_OUTSIDE;
  });
}
