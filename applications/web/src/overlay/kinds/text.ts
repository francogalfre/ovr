import type { TextFigure } from "@ovr/contracts/overlay/figures";
import { selectFigureColor, selectFigureFont } from "@/overlay/figures/style";
import { OUTLINE_WIDTH_IN_PIXELS } from "@/overlay/limits";
import { projectPoint } from "@/overlay/project";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import type { DrawingRenderContext, DrawingSurface } from "@/overlay/schema";

export type PixelTextRequest = {
  surface: DrawingSurface;
  context: DrawingRenderContext;
  point: PixelPoint;
  text: string;
  font: string;
  color: string;
};

export function paintText(request: PixelTextRequest): void {
  const surface = request.surface;

  surface.font = request.font;
  surface.textAlign = "center";
  surface.textBaseline = "middle";
  surface.lineJoin = "round";
  surface.lineWidth = OUTLINE_WIDTH_IN_PIXELS * 2;
  surface.strokeStyle = request.context.palette.umbra;
  surface.strokeText(request.text, request.point.x, request.point.y);
  surface.fillStyle = request.color;
  surface.fillText(request.text, request.point.x, request.point.y);
}

export function renderText(figure: TextFigure, context: DrawingRenderContext): void {
  paintText({
    surface: context.surface,
    context,
    point: projectPoint(figure.at, context.projection),
    text: figure.text,
    font: selectFigureFont(figure.size),
    color: selectFigureColor(figure.color, context.palette),
  });
}
