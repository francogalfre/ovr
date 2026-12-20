import { BOX_CORNER_RADIUS_IN_PIXELS, MARK_STROKE_IN_PIXELS } from "@/overlay/limits";
import { selectDrawingColor, strokePathWithOutline } from "@/overlay/paint";
import { projectBox } from "@/overlay/project";
import type { BoxDrawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingRenderContext } from "@/overlay/schema";

export function renderBox(drawing: BoxDrawing, context: DrawingRenderContext): void {
  const box = projectBox(drawing.box, context.projection);
  const color = selectDrawingColor(drawing, context.palette);
  const cornerRadius = Math.min(
    BOX_CORNER_RADIUS_IN_PIXELS,
    Math.abs(box.width) / 2,
    Math.abs(box.height) / 2,
  );

  context.surface.beginPath();
  context.surface.roundRect(box.x, box.y, box.width, box.height, cornerRadius);
  strokePathWithOutline(context.surface, context.palette, color, MARK_STROKE_IN_PIXELS);
}
