import type { LabelDrawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  LABEL_FONT,
  LABEL_HEIGHT_IN_PIXELS,
  LABEL_OFFSET_ABOVE_RING_IN_PIXELS,
  LABEL_OFFSET_ABOVE_POINT_IN_PIXELS,
  LABEL_PADDING_HORIZONTAL_IN_PIXELS,
} from "@ovr/drawing/overlay/limits";
import { keepInsideCanvas } from "@ovr/drawing/overlay/kinds/inside";
import { selectDrawingColor } from "@ovr/drawing/overlay/paint";
import { projectPoint } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext, PixelBox } from "@ovr/drawing/overlay/schema";

export function measureLabelBox(
  center: PixelPoint,
  text: string,
  context: DrawingRenderContext,
): PixelBox {
  context.surface.font = LABEL_FONT;

  const size = {
    width: context.surface.measureText(text).width + 2 * LABEL_PADDING_HORIZONTAL_IN_PIXELS,
    height: LABEL_HEIGHT_IN_PIXELS,
  };
  const inside = keepInsideCanvas(center, size, context.projection.canvasSize);

  return { x: inside.x - size.width / 2, y: inside.y - size.height / 2, ...size };
}

export function placeLabelAboveMark(point: PixelPoint): PixelPoint {
  return { x: point.x, y: point.y - LABEL_OFFSET_ABOVE_RING_IN_PIXELS };
}

export function renderLabelText(
  center: PixelPoint,
  text: string,
  color: string,
  context: DrawingRenderContext,
): void {
  const surface = context.surface;
  const box = measureLabelBox(center, text, context);

  surface.beginPath();
  surface.roundRect(box.x, box.y, box.width, box.height, box.height / 2);
  surface.fillStyle = context.palette.backdrop;
  surface.fill();

  surface.fillStyle = color;
  surface.textAlign = "center";
  surface.textBaseline = "middle";
  surface.fillText(text, box.x + box.width / 2, box.y + box.height / 2);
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

  renderLabelText(placeLabelAboveMark(point), drawing.text, color, context);
}
