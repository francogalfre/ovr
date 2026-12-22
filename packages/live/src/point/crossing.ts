import type { Coordinates } from "@ovr/contracts/point/schema";

function orientation(start: Coordinates, end: Coordinates, point: Coordinates): number {
  const [startY, startX] = start;
  const [endY, endX] = end;
  const [pointY, pointX] = point;

  return Math.sign((endX - startX) * (pointY - startY) - (endY - startY) * (pointX - startX));
}

function isWithinBounds(start: Coordinates, end: Coordinates, point: Coordinates): boolean {
  return point.every((coordinate, axis) => {
    const low = Math.min(start[axis] ?? 0, end[axis] ?? 0);
    const high = Math.max(start[axis] ?? 0, end[axis] ?? 0);

    return coordinate >= low && coordinate <= high;
  });
}

function isTouching(start: Coordinates, end: Coordinates, point: Coordinates): boolean {
  return orientation(start, end, point) === 0 && isWithinBounds(start, end, point);
}

function doSegmentsMeet(
  firstStart: Coordinates,
  firstEnd: Coordinates,
  secondStart: Coordinates,
  secondEnd: Coordinates,
): boolean {
  const isStraddled =
    orientation(firstStart, firstEnd, secondStart) * orientation(firstStart, firstEnd, secondEnd) <
      0 &&
    orientation(secondStart, secondEnd, firstStart) *
      orientation(secondStart, secondEnd, firstEnd) <
      0;

  return (
    isStraddled ||
    isTouching(firstStart, firstEnd, secondStart) ||
    isTouching(firstStart, firstEnd, secondEnd) ||
    isTouching(secondStart, secondEnd, firstStart) ||
    isTouching(secondStart, secondEnd, firstEnd)
  );
}

export function isSelfCrossing(points: readonly Coordinates[]): boolean {
  const edges = points.map((start, index) => ({
    start,
    end: points[(index + 1) % points.length] ?? start,
  }));

  return edges.some((first, firstIndex) =>
    edges.some((second, secondIndex) => {
      const isApart =
        secondIndex > firstIndex + 1 && (firstIndex > 0 || secondIndex < edges.length - 1);

      return isApart && doSegmentsMeet(first.start, first.end, second.start, second.end);
    }),
  );
}
