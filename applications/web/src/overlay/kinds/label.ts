import {
  LABEL_CORNER_RADIUS_IN_PIXELS,
  LABEL_FONT,
  LABEL_HEIGHT_IN_PIXELS,
  LABEL_OFFSET_ABOVE_POINT_IN_PIXELS,
  LABEL_PADDING_HORIZONTAL_IN_PIXELS,
  OUTLINE_WIDTH_IN_PIXELS,
} from "@/overlay/limits";
import { selectDrawingColor } from "@/overlay/paint";
import { projectPoint } from "@/overlay/project";
import type { LabelDrawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingRenderContext } from "@/overlay/schema";

export function renderLabel(drawing: LabelDrawing, context: DrawingRenderContext): void {
  const surface = context.surface;
  const point = projectPoint(drawing.point, context.projection);
  const color = selectDrawingColor(drawing, context.palette);

  surface.font = LABEL_FONT;

  const textWidth = surface.measureText(drawing.text).width;
  const width = textWidth + 2 * LABEL_PADDING_HORIZONTAL_IN_PIXELS;
  const height = LABEL_HEIGHT_IN_PIXELS;
  const left = point.x - width / 2;
  const top = point.y - LABEL_OFFSET_ABOVE_POINT_IN_PIXELS;

  surface.beginPath();
  surface.roundRect(left, top, width, height, LABEL_CORNER_RADIUS_IN_PIXELS);
  surface.fillStyle = context.palette.umbra;
  surface.fill();

  const inset = OUTLINE_WIDTH_IN_PIXELS;
  surface.beginPath();
  surface.roundRect(
    left + inset,
    top + inset,
    width - 2 * inset,
    height - 2 * inset,
    Math.max(LABEL_CORNER_RADIUS_IN_PIXELS - inset, 0),
  );
  surface.fillStyle = color;
  surface.fill();

  surface.fillStyle = context.palette.umbra;
  surface.textAlign = "center";
  surface.textBaseline = "middle";
  surface.fillText(drawing.text, left + width / 2, top + height / 2);
}
