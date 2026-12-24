import type { CircleFigure } from "@ovr/contracts/overlay/figures";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { selectFigureColor, selectFigureStrokeWidth } from "@ovr/drawing/overlay/figures/style";
import { strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import { projectPoint, projectRadius } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext, DrawingSurface } from "@ovr/drawing/overlay/schema";

const FULL_CIRCLE_IN_RADIANS = Math.PI * 2;

export type PixelCircleRequest = {
  surface: DrawingSurface;
  context: DrawingRenderContext;
  center: PixelPoint;
  radiusInPixels: number;
  color: string;
  strokeWidthInPixels: number;
};

export function drawCircleOutline(request: PixelCircleRequest): void {
  if (request.radiusInPixels <= 0) {
    return;
  }

  request.surface.beginPath();
  request.surface.arc(
    request.center.x,
    request.center.y,
    request.radiusInPixels,
    0,
    FULL_CIRCLE_IN_RADIANS,
  );
  request.surface.closePath();
  strokePathWithOutline({
    surface: request.surface,
    palette: request.context.palette,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
    pathLengthInPixels: FULL_CIRCLE_IN_RADIANS * request.radiusInPixels,
    progress: request.context.progress,
  });
}

export function fillCircle(
  surface: DrawingSurface,
  center: PixelPoint,
  radiusInPixels: number,
  color: string,
): void {
  surface.beginPath();
  surface.arc(center.x, center.y, radiusInPixels, 0, FULL_CIRCLE_IN_RADIANS);
  surface.closePath();
  surface.fillStyle = color;
  surface.fill();
}

export function renderCircle(figure: CircleFigure, context: DrawingRenderContext): void {
  drawCircleOutline({
    surface: context.surface,
    context,
    center: projectPoint(figure.center, context.projection),
    radiusInPixels: projectRadius(figure.radius, context.projection),
    color: selectFigureColor(figure.color, context.palette),
    strokeWidthInPixels: selectFigureStrokeWidth(figure.width),
  });
}
