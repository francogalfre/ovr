import type { RingDrawing } from "@ovr/contracts/overlay/drawing";

import { MARK_STROKE_IN_PIXELS, RING_RADIUS_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import { selectDrawingColor, strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import { projectPoint } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext } from "@ovr/drawing/overlay/schema";

const FULL_CIRCLE_IN_RADIANS = Math.PI * 2;

export function renderRing(drawing: RingDrawing, context: DrawingRenderContext): void {
  const center = projectPoint(drawing.center, context.projection);
  const color = selectDrawingColor(drawing, context.palette);

  context.surface.beginPath();
  context.surface.arc(center.x, center.y, RING_RADIUS_IN_PIXELS, 0, FULL_CIRCLE_IN_RADIANS);
  context.surface.closePath();
  strokePathWithOutline({
    surface: context.surface,
    palette: context.palette,
    color,
    strokeWidthInPixels: MARK_STROKE_IN_PIXELS,
    pathLengthInPixels: FULL_CIRCLE_IN_RADIANS * RING_RADIUS_IN_PIXELS,
    progress: context.progress,
  });
}
