import type { Figure } from "@ovr/contracts/overlay/figures";
import type { FigureDrawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { renderCircle } from "@ovr/drawing/overlay/kinds/circle";
import { renderLabelAbove } from "@ovr/drawing/overlay/kinds/label";
import { renderLine } from "@ovr/drawing/overlay/kinds/line";
import { renderPath } from "@ovr/drawing/overlay/kinds/path";
import { renderSketch } from "@ovr/drawing/overlay/kinds/sketch";
import { renderComposite } from "@ovr/drawing/overlay/kinds/symbol";
import { renderText } from "@ovr/drawing/overlay/kinds/text";
import { projectPoint } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext, ProjectionRequest } from "@ovr/drawing/overlay/schema";

function renderFigureBody(figure: Figure, context: DrawingRenderContext): void {
  switch (figure.kind) {
    case "path":
      renderPath(figure, context);
      return;
    case "circle":
      renderCircle(figure, context);
      return;
    case "line":
      renderLine(figure, context);
      return;
    case "text":
      renderText(figure, context);
      return;
    case "sketch":
      renderSketch(figure, context);
      return;
    case "smiley":
    case "checkmark":
    case "cross":
    case "star":
    case "underline":
      renderComposite(figure, context);
      return;
  }
}

function figureAnchor(figure: Figure, projection: ProjectionRequest): PixelPoint | null {
  switch (figure.kind) {
    case "path": {
      const firstPoint = figure.points[0];

      return firstPoint === undefined ? null : projectPoint(firstPoint, projection);
    }
    case "line":
      return projectPoint(
        { x: (figure.from.x + figure.to.x) / 2, y: (figure.from.y + figure.to.y) / 2 },
        projection,
      );
    case "circle":
    case "sketch":
      return projectPoint(figure.center, projection);
    default:
      return projectPoint(figure.at, projection);
  }
}

export function renderFigure(figure: Figure, context: DrawingRenderContext): void {
  renderFigureBody(figure, context);

  if (figure.kind === "text" || figure.kind === "sketch" || figure.label === undefined) {
    return;
  }

  const anchor = figureAnchor(figure, context.projection);

  if (anchor === null) {
    return;
  }

  renderLabelAbove(anchor, figure.label, context.palette.white, context);
}

export function computeFigureDrawingAnchor(
  drawing: FigureDrawing,
  projection: ProjectionRequest,
): PixelPoint {
  const firstFigure = drawing.figures[0];

  if (firstFigure === undefined) {
    return { x: projection.canvasSize.width / 2, y: projection.canvasSize.height / 2 };
  }

  return (
    figureAnchor(firstFigure, projection) ?? {
      x: projection.canvasSize.width / 2,
      y: projection.canvasSize.height / 2,
    }
  );
}

export function renderFigureDrawing(drawing: FigureDrawing, context: DrawingRenderContext): void {
  for (const figure of drawing.figures) {
    renderFigure(figure, context);
  }
}
