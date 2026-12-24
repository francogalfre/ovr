import type { LineFigure } from "@ovr/contracts/overlay/figures";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { selectFigureColor, selectFigureStrokeWidth } from "@ovr/drawing/overlay/figures/style";
import { drawHeadedPolyline } from "@ovr/drawing/overlay/kinds/path";
import { strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import { projectPoint } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext, DrawingSurface } from "@ovr/drawing/overlay/schema";

export type PixelSegmentRequest = {
  surface: DrawingSurface;
  context: DrawingRenderContext;
  from: PixelPoint;
  to: PixelPoint;
  color: string;
  strokeWidthInPixels: number;
};

export function drawSegment(request: PixelSegmentRequest): void {
  const distanceInPixels = Math.hypot(request.to.x - request.from.x, request.to.y - request.from.y);

  if (distanceInPixels === 0) {
    return;
  }

  request.surface.beginPath();
  request.surface.moveTo(request.from.x, request.from.y);
  request.surface.lineTo(request.to.x, request.to.y);
  strokePathWithOutline({
    surface: request.surface,
    palette: request.context.palette,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
    pathLengthInPixels: distanceInPixels,
    progress: request.context.progress,
  });
}

export function renderLine(figure: LineFigure, context: DrawingRenderContext): void {
  const segment = {
    surface: context.surface,
    context,
    from: projectPoint(figure.from, context.projection),
    to: projectPoint(figure.to, context.projection),
    color: selectFigureColor(figure.color, context.palette),
    strokeWidthInPixels: selectFigureStrokeWidth(figure.width),
  };

  if (!figure.arrow) {
    drawSegment(segment);
    return;
  }

  drawHeadedPolyline({
    ...segment,
    points: [segment.from, segment.to],
    isClosed: false,
    isSmooth: false,
  });
}
