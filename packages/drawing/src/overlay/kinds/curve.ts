import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import type { CurveRequest, DrawingSurface } from "@ovr/drawing/overlay/schema";

const MINIMUM_CLOSED_CURVE_POINT_COUNT = 3;

export function traceCurve(request: CurveRequest): void {
  const points = request.isClosed ? dropRepeatedEnd(request.points) : request.points;

  if (request.isClosed && points.length >= MINIMUM_CLOSED_CURVE_POINT_COUNT) {
    traceClosedCurve(request.surface, points);
  } else {
    traceOpenCurve(request.surface, points);
  }
}

function dropRepeatedEnd(points: readonly PixelPoint[]): readonly PixelPoint[] {
  const firstPoint = points[0];
  const lastPoint = points.at(-1);
  const isEndRepeated = firstPoint?.x === lastPoint?.x && firstPoint?.y === lastPoint?.y;

  return isEndRepeated ? points.slice(0, -1) : points;
}

function traceClosedCurve(surface: DrawingSurface, points: readonly PixelPoint[]): void {
  const firstPoint = points[0];
  const lastPoint = points.at(-1);

  if (firstPoint === undefined || lastPoint === undefined) {
    return;
  }

  const start = computeMidpoint(lastPoint, firstPoint);

  surface.moveTo(start.x, start.y);

  for (const [index, point] of points.entries()) {
    const end = computeMidpoint(point, points[index + 1] ?? firstPoint);

    surface.quadraticCurveTo(point.x, point.y, end.x, end.y);
  }
}

function traceOpenCurve(surface: DrawingSurface, points: readonly PixelPoint[]): void {
  const firstPoint = points[0];
  const lastPoint = points.at(-1);

  if (firstPoint === undefined || lastPoint === undefined) {
    return;
  }

  const controlPoints = points.slice(1, -1);

  surface.moveTo(firstPoint.x, firstPoint.y);

  for (const [index, point] of controlPoints.entries()) {
    const nextControlPoint = controlPoints[index + 1];
    const end =
      nextControlPoint === undefined ? lastPoint : computeMidpoint(point, nextControlPoint);

    surface.quadraticCurveTo(point.x, point.y, end.x, end.y);
  }

  if (controlPoints.length === 0) {
    surface.lineTo(lastPoint.x, lastPoint.y);
  }
}

function computeMidpoint(first: PixelPoint, second: PixelPoint): PixelPoint {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}
