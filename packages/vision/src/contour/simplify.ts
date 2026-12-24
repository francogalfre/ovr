import {
  MAXIMUM_OUTLINE_POINT_COUNT,
  MINIMUM_OUTLINE_POINT_COUNT,
} from "@ovr/contracts/point/limits";

import { isSelfCrossing } from "@ovr/vision/contour/crossing";
import {
  SIMPLIFY_ATTEMPT_COUNT,
  SIMPLIFY_TOLERANCE_GROWTH,
  SIMPLIFY_TOLERANCE_IN_PIXELS,
} from "@ovr/vision/contour/limits";
import type { Position } from "@ovr/vision/contour/schema";

export function simplifyRing(corners: readonly Position[]): Position[] | null {
  let tolerance = SIMPLIFY_TOLERANCE_IN_PIXELS;

  for (let attempt = 0; attempt < SIMPLIFY_ATTEMPT_COUNT; attempt += 1) {
    const ring = reduceRing(corners, tolerance);

    if (ring.length <= MAXIMUM_OUTLINE_POINT_COUNT && !isSelfCrossing(ring)) {
      return fillRing(ring);
    }

    tolerance *= SIMPLIFY_TOLERANCE_GROWTH;
  }

  return null;
}

function reduceRing(corners: readonly Position[], tolerance: number): Position[] {
  const [first] = corners;

  if (first === undefined) {
    return [];
  }

  const distances = corners.map((corner) => Math.hypot(corner.x - first.x, corner.y - first.y));
  const far = distances.indexOf(Math.max(...distances));
  const there = reducePath(corners.slice(0, far + 1), tolerance);
  const back = reducePath([...corners.slice(far), first], tolerance);

  return [...there.slice(0, -1), ...back.slice(0, -1)];
}

function reducePath(path: readonly Position[], tolerance: number): Position[] {
  const start = path[0];
  const end = path.at(-1);

  if (start === undefined || end === undefined || path.length < 3) {
    return [...path];
  }

  const distances = path.map((corner) => measureDistance(corner, start, end));
  const farthest = Math.max(...distances);

  if (farthest <= tolerance) {
    return [start, end];
  }

  const split = distances.indexOf(farthest);
  const head = reducePath(path.slice(0, split + 1), tolerance);

  return [...head.slice(0, -1), ...reducePath(path.slice(split), tolerance)];
}

function measureDistance(corner: Position, start: Position, end: Position): number {
  const x = end.x - start.x;
  const y = end.y - start.y;
  const length = x * x + y * y;
  const along = length === 0 ? 0 : ((corner.x - start.x) * x + (corner.y - start.y) * y) / length;
  const share = Math.min(1, Math.max(0, along));

  return Math.hypot(corner.x - start.x - share * x, corner.y - start.y - share * y);
}

function fillRing(ring: readonly Position[]): Position[] | null {
  const filled = [...ring];

  if (filled.length < 3) {
    return null;
  }

  while (filled.length < MINIMUM_OUTLINE_POINT_COUNT) {
    const lengths = filled.map((corner, index) => {
      const next = filled[(index + 1) % filled.length] ?? corner;

      return Math.hypot(next.x - corner.x, next.y - corner.y);
    });
    const longest = lengths.indexOf(Math.max(...lengths));
    const from = filled[longest] ?? { x: 0, y: 0 };
    const to = filled[(longest + 1) % filled.length] ?? from;

    filled.splice(longest + 1, 0, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
  }

  return filled;
}
