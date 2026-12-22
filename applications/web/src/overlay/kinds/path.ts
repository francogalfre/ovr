import type { PathFigure } from "@ovr/contracts/overlay/figures";
import { selectFigureColor, selectFigureStrokeWidth } from "@/overlay/figures/style";
import { strokePathWithOutline } from "@/overlay/paint";
import { projectPoint } from "@/overlay/project";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import type { DrawingRenderContext, DrawingSurface } from "@/overlay/schema";

export type PixelPolylineRequest = {
  surface: DrawingSurface;
  context: DrawingRenderContext;
  points: readonly PixelPoint[];
  isClosed: boolean;
  isSmooth: boolean;
  color: string;
  strokeWidthInPixels: number;
};

function midpoint(first: PixelPoint, second: PixelPoint): PixelPoint {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

function tracePolyline(request: PixelPolylineRequest): void {
  const surface = request.surface;
  const firstPoint = request.points[0];

  if (firstPoint === undefined) {
    return;
  }

  surface.moveTo(firstPoint.x, firstPoint.y);

  if (request.isSmooth) {
    traceSmoothPolyline(request);
  } else {
    traceStraightPolyline(request);
  }

  if (request.isClosed) {
    surface.closePath();
  }
}

function traceStraightPolyline(request: PixelPolylineRequest): void {
  for (const point of request.points.slice(1)) {
    request.surface.lineTo(point.x, point.y);
  }
}

function traceSmoothPolyline(request: PixelPolylineRequest): void {
  const lastIndex = request.points.length - 1;

  for (let index = 1; index < lastIndex; index += 1) {
    const point = request.points[index];
    const nextPoint = request.points[index + 1];

    if (point === undefined || nextPoint === undefined) {
      continue;
    }

    const nextMidpoint = midpoint(point, nextPoint);

    request.surface.quadraticCurveTo(point.x, point.y, nextMidpoint.x, nextMidpoint.y);
  }

  const lastPoint = request.points[lastIndex];

  if (lastPoint !== undefined) {
    request.surface.lineTo(lastPoint.x, lastPoint.y);
  }
}

function computePolylineLength(points: readonly PixelPoint[], isClosed: boolean): number {
  let lengthInPixels = 0;

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];

    if (previous === undefined || current === undefined) {
      continue;
    }

    lengthInPixels += Math.hypot(current.x - previous.x, current.y - previous.y);
  }

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  if (isClosed && firstPoint !== undefined && lastPoint !== undefined) {
    lengthInPixels += Math.hypot(firstPoint.x - lastPoint.x, firstPoint.y - lastPoint.y);
  }

  return lengthInPixels;
}

export function drawPolyline(request: PixelPolylineRequest): void {
  if (request.points.length < 2) {
    return;
  }

  request.surface.beginPath();
  tracePolyline(request);
  strokePathWithOutline({
    surface: request.surface,
    palette: request.context.palette,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
    pathLengthInPixels: computePolylineLength(request.points, request.isClosed),
    progress: request.context.progress,
  });
}

export function renderPath(figure: PathFigure, context: DrawingRenderContext): void {
  drawPolyline({
    surface: context.surface,
    context,
    points: figure.points.map((point) => projectPoint(point, context.projection)),
    isClosed: figure.closed,
    isSmooth: figure.smooth,
    color: selectFigureColor(figure.color, context.palette),
    strokeWidthInPixels: selectFigureStrokeWidth(figure.width),
  });
}
