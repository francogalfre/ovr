import { MARK_STROKE_IN_PIXELS, RING_RADIUS_IN_PIXELS } from "@/overlay/limits";
import { selectDrawingColor, strokePathWithOutline } from "@/overlay/paint";
import { projectPoint } from "@/overlay/project";
import type { RingDrawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingRenderContext } from "@/overlay/schema";

export function renderRing(drawing: RingDrawing, context: DrawingRenderContext): void {
  const center = projectPoint(drawing.center, context.projection);
  const color = selectDrawingColor(drawing, context.palette);

  context.surface.beginPath();
  context.surface.arc(center.x, center.y, RING_RADIUS_IN_PIXELS, 0, Math.PI * 2);
  context.surface.closePath();
  strokePathWithOutline(context.surface, context.palette, color, MARK_STROKE_IN_PIXELS);
}
