import type { PathFigure } from "@ovr/contracts/overlay/figures";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { selectFigureColor, selectFigureStrokeWidth } from "@ovr/drawing/overlay/figures/style";
import { traceCurve } from "@ovr/drawing/overlay/kinds/curve";
import { drawHead, measureHeadLength } from "@ovr/drawing/overlay/kinds/head";
import { strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import { projectPoint } from "@ovr/drawing/overlay/project";
import { trimForHead } from "@ovr/drawing/overlay/trim";
import type { DrawingRenderContext, PixelPolylineRequest } from "@ovr/drawing/overlay/schema";

function tracePolyline(request: PixelPolylineRequest): void {
  if (request.isSmooth) {
    traceCurve(request);
  } else {
    traceStraightPolyline(request);
  }

  if (request.isClosed) {
    request.surface.closePath();
  }
}

function traceStraightPolyline(request: PixelPolylineRequest): void {
  const [firstPoint, ...remainingPoints] = request.points;

  if (firstPoint === undefined) {
    return;
  }

  request.surface.moveTo(firstPoint.x, firstPoint.y);

  for (const point of remainingPoints) {
    request.surface.lineTo(point.x, point.y);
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

export function drawHeadedPolyline(request: PixelPolylineRequest): void {
  const headLength = measureHeadLength(computePolylineLength(request.points, false));
  const { points, head } = trimForHead(request.points, headLength);

  drawPolyline({ ...request, points, isClosed: false });

  if (head !== null) {
    const { surface, color } = request;
    const { palette, progress } = request.context;

    drawHead({ surface, palette, color, head, progress });
  }
}

export function renderPath(figure: PathFigure, context: DrawingRenderContext): void {
  const draw = figure.arrow ? drawHeadedPolyline : drawPolyline;

  draw({
    surface: context.surface,
    context,
    points: figure.points.map((point) => projectPoint(point, context.projection)),
    isClosed: figure.closed,
    isSmooth: figure.smooth,
    color: selectFigureColor(figure.color, context.palette),
    strokeWidthInPixels: selectFigureStrokeWidth(figure.width),
  });
}
