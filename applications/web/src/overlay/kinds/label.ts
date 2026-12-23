import {
  LABEL_FONT,
  LABEL_HEIGHT_IN_PIXELS,
  LABEL_OFFSET_ABOVE_RING_IN_PIXELS,
  LABEL_OFFSET_ABOVE_POINT_IN_PIXELS,
  LABEL_PADDING_HORIZONTAL_IN_PIXELS,
} from "@/overlay/limits";
import { keepInsideCanvas } from "@/overlay/kinds/inside";
import { selectDrawingColor } from "@/overlay/paint";
import { projectPoint } from "@/overlay/project";
import type { LabelDrawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import type { DrawingRenderContext } from "@/overlay/schema";

export function renderLabelText(
  center: PixelPoint,
  text: string,
  color: string,
  context: DrawingRenderContext,
): void {
  const surface = context.surface;

  surface.font = LABEL_FONT;

  const size = {
    width: surface.measureText(text).width + 2 * LABEL_PADDING_HORIZONTAL_IN_PIXELS,
    height: LABEL_HEIGHT_IN_PIXELS,
  };
  const inside = keepInsideCanvas(center, size, context.projection.canvasSize);

  surface.beginPath();
  surface.roundRect(
    inside.x - size.width / 2,
    inside.y - size.height / 2,
    size.width,
    size.height,
    size.height / 2,
  );
  surface.fillStyle = context.palette.backdrop;
  surface.fill();

  surface.fillStyle = color;
  surface.textAlign = "center";
  surface.textBaseline = "middle";
  surface.fillText(text, inside.x, inside.y);
}

export function renderLabelAbove(
  point: PixelPoint,
  text: string,
  color: string,
  context: DrawingRenderContext,
): void {
  const center = { x: point.x, y: point.y - LABEL_OFFSET_ABOVE_POINT_IN_PIXELS };

  renderLabelText(center, text, color, context);
}

export function renderLabel(drawing: LabelDrawing, context: DrawingRenderContext): void {
  const color = selectDrawingColor(drawing, context.palette);
  const point = projectPoint(drawing.point, context.projection);

  const center = { x: point.x, y: point.y - LABEL_OFFSET_ABOVE_RING_IN_PIXELS };

  renderLabelText(center, drawing.text, color, context);
}
