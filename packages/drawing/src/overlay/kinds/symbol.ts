import type { CompositeFigure } from "@ovr/contracts/overlay/figures";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { selectFigureColor, selectFigureStrokeWidth } from "@ovr/drawing/overlay/figures/style";
import { drawCircleOutline, fillCircle } from "@ovr/drawing/overlay/kinds/circle";
import { drawSegment } from "@ovr/drawing/overlay/kinds/line";
import { drawPolyline } from "@ovr/drawing/overlay/kinds/path";
import { projectPoint, projectRadius } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext } from "@ovr/drawing/overlay/schema";

const SMILEY_EYE_OFFSET_X = 0.35;
const SMILEY_EYE_OFFSET_Y = -0.22;
const SMILEY_EYE_RADIUS = 0.1;
const SMILEY_MOUTH_RADIUS = 0.55;
const SMILEY_MOUTH_START_ANGLE = Math.PI * 0.2;
const SMILEY_MOUTH_END_ANGLE = Math.PI * 0.8;
const SMILEY_MOUTH_POINT_COUNT = 5;
const CHECKMARK_LEFT = -0.55;
const CHECKMARK_MIDDLE_X = -0.14;
const CHECKMARK_MIDDLE_Y = 0.4;
const CHECKMARK_RIGHT = 0.62;
const CHECKMARK_RIGHT_Y = -0.46;
const CROSS_EXTENT = 0.5;
const STAR_POINT_COUNT = 10;
const STAR_INNER_RADIUS_RATIO = 0.42;
const STAR_START_ANGLE = -Math.PI / 2;
const UNDERLINE_EXTENT = 1;
const UNDERLINE_RISE = 0.08;

type SymbolRequest = {
  context: DrawingRenderContext;
  center: PixelPoint;
  radiusInPixels: number;
  color: string;
  strokeWidthInPixels: number;
};

function relativePoint(
  center: PixelPoint,
  radiusInPixels: number,
  offsetX: number,
  offsetY: number,
): PixelPoint {
  return {
    x: center.x + offsetX * radiusInPixels,
    y: center.y + offsetY * radiusInPixels,
  };
}

function drawSmiley(request: SymbolRequest): void {
  drawCircleOutline({
    surface: request.context.surface,
    context: request.context,
    center: request.center,
    radiusInPixels: request.radiusInPixels,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
  });

  const eyeRadius = request.radiusInPixels * SMILEY_EYE_RADIUS;
  const leftEye = relativePoint(
    request.center,
    request.radiusInPixels,
    -SMILEY_EYE_OFFSET_X,
    SMILEY_EYE_OFFSET_Y,
  );
  const rightEye = relativePoint(
    request.center,
    request.radiusInPixels,
    SMILEY_EYE_OFFSET_X,
    SMILEY_EYE_OFFSET_Y,
  );

  fillCircle(request.context.surface, leftEye, eyeRadius, request.color);
  fillCircle(request.context.surface, rightEye, eyeRadius, request.color);

  const mouthRadius = request.radiusInPixels * SMILEY_MOUTH_RADIUS;
  const mouthPoints: PixelPoint[] = [];

  for (let index = 0; index < SMILEY_MOUTH_POINT_COUNT; index += 1) {
    const angle =
      SMILEY_MOUTH_START_ANGLE +
      ((SMILEY_MOUTH_END_ANGLE - SMILEY_MOUTH_START_ANGLE) * index) /
        (SMILEY_MOUTH_POINT_COUNT - 1);

    mouthPoints.push({
      x: request.center.x + Math.cos(angle) * mouthRadius,
      y: request.center.y + Math.sin(angle) * mouthRadius,
    });
  }

  drawPolyline({
    surface: request.context.surface,
    context: request.context,
    points: mouthPoints,
    isClosed: false,
    isSmooth: true,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
  });
}

function drawCheckmark(request: SymbolRequest): void {
  drawPolyline({
    surface: request.context.surface,
    context: request.context,
    points: [
      relativePoint(request.center, request.radiusInPixels, CHECKMARK_LEFT, 0),
      relativePoint(request.center, request.radiusInPixels, CHECKMARK_MIDDLE_X, CHECKMARK_MIDDLE_Y),
      relativePoint(request.center, request.radiusInPixels, CHECKMARK_RIGHT, CHECKMARK_RIGHT_Y),
    ],
    isClosed: false,
    isSmooth: false,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
  });
}

function drawCross(request: SymbolRequest): void {
  const topLeft = relativePoint(
    request.center,
    request.radiusInPixels,
    -CROSS_EXTENT,
    -CROSS_EXTENT,
  );
  const bottomRight = relativePoint(
    request.center,
    request.radiusInPixels,
    CROSS_EXTENT,
    CROSS_EXTENT,
  );
  const bottomLeft = relativePoint(
    request.center,
    request.radiusInPixels,
    -CROSS_EXTENT,
    CROSS_EXTENT,
  );
  const topRight = relativePoint(
    request.center,
    request.radiusInPixels,
    CROSS_EXTENT,
    -CROSS_EXTENT,
  );

  drawSegment({
    surface: request.context.surface,
    context: request.context,
    from: topLeft,
    to: bottomRight,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
  });
  drawSegment({
    surface: request.context.surface,
    context: request.context,
    from: bottomLeft,
    to: topRight,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
  });
}

function buildStarPoints(request: SymbolRequest): PixelPoint[] {
  const points: PixelPoint[] = [];

  for (let index = 0; index < STAR_POINT_COUNT; index += 1) {
    const angle = STAR_START_ANGLE + (index * Math.PI * 2) / STAR_POINT_COUNT;
    const radiusRatio = index % 2 === 0 ? 1 : STAR_INNER_RADIUS_RATIO;

    points.push({
      x: request.center.x + Math.cos(angle) * request.radiusInPixels * radiusRatio,
      y: request.center.y + Math.sin(angle) * request.radiusInPixels * radiusRatio,
    });
  }

  return points;
}

function drawStar(request: SymbolRequest): void {
  drawPolyline({
    surface: request.context.surface,
    context: request.context,
    points: buildStarPoints(request),
    isClosed: true,
    isSmooth: false,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
  });
}

function drawUnderline(request: SymbolRequest): void {
  drawPolyline({
    surface: request.context.surface,
    context: request.context,
    points: [
      relativePoint(request.center, request.radiusInPixels, -UNDERLINE_EXTENT, 0),
      relativePoint(request.center, request.radiusInPixels, 0, UNDERLINE_RISE),
      relativePoint(request.center, request.radiusInPixels, UNDERLINE_EXTENT, 0),
    ],
    isClosed: false,
    isSmooth: true,
    color: request.color,
    strokeWidthInPixels: request.strokeWidthInPixels,
  });
}

export function renderComposite(figure: CompositeFigure, context: DrawingRenderContext): void {
  const request: SymbolRequest = {
    context,
    center: projectPoint(figure.at, context.projection),
    radiusInPixels: projectRadius(figure.size, context.projection),
    color: selectFigureColor(figure.color, context.palette),
    strokeWidthInPixels: selectFigureStrokeWidth(figure.width),
  };

  switch (figure.kind) {
    case "smiley":
      drawSmiley(request);
      return;
    case "checkmark":
      drawCheckmark(request);
      return;
    case "cross":
      drawCross(request);
      return;
    case "star":
      drawStar(request);
      return;
    case "underline":
      drawUnderline(request);
      return;
  }
}
