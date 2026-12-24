import type { Position } from "@ovr/vision/contour/schema";

export function isSelfCrossing(corners: readonly Position[]): boolean {
  const edges = corners.map((start, index) => ({
    start,
    end: corners[(index + 1) % corners.length] ?? start,
  }));

  return edges.some((first, firstIndex) =>
    edges.some((second, secondIndex) => {
      const isApart =
        secondIndex > firstIndex + 1 && (firstIndex > 0 || secondIndex < edges.length - 1);

      return isApart && doSegmentsCross(first.start, first.end, second.start, second.end);
    }),
  );
}

function doSegmentsCross(
  firstStart: Position,
  firstEnd: Position,
  secondStart: Position,
  secondEnd: Position,
): boolean {
  return (
    orientation(firstStart, firstEnd, secondStart) * orientation(firstStart, firstEnd, secondEnd) <
      0 &&
    orientation(secondStart, secondEnd, firstStart) *
      orientation(secondStart, secondEnd, firstEnd) <
      0
  );
}

function orientation(start: Position, end: Position, point: Position): number {
  return Math.sign(
    (end.x - start.x) * (point.y - start.y) - (end.y - start.y) * (point.x - start.x),
  );
}
