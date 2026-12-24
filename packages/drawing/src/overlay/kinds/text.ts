import type { TextFigure } from "@ovr/contracts/overlay/figures";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { selectFigureColor, selectFigureFont } from "@ovr/drawing/overlay/figures/style";
import { keepInsideCanvas } from "@ovr/drawing/overlay/kinds/inside";
import { LABEL_HEIGHT_IN_PIXELS, OUTLINE_WIDTH_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import { projectPoint } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext, DrawingSurface } from "@ovr/drawing/overlay/schema";

export type PixelTextRequest = {
  surface: DrawingSurface;
  context: DrawingRenderContext;
  point: PixelPoint;
  text: string;
  font: string;
  color: string;
};

function paintText(request: PixelTextRequest): void {
  const surface = request.surface;

  surface.font = request.font;
  surface.textAlign = "center";
  surface.textBaseline = "middle";
  surface.lineJoin = "round";
  surface.lineWidth = OUTLINE_WIDTH_IN_PIXELS * 2;
  surface.strokeStyle = request.context.palette.outline;

  const size = { width: surface.measureText(request.text).width, height: LABEL_HEIGHT_IN_PIXELS };
  const inside = keepInsideCanvas(request.point, size, request.context.projection.canvasSize);

  surface.strokeText(request.text, inside.x, inside.y);
  surface.fillStyle = request.color;
  surface.fillText(request.text, inside.x, inside.y);
}

export function renderText(figure: TextFigure, context: DrawingRenderContext): void {
  paintText({
    surface: context.surface,
    context,
    point: projectPoint(figure.at, context.projection),
    text: figure.text,
    font: selectFigureFont(figure.textSize),
    color: selectFigureColor(figure.color, context.palette),
  });
}
