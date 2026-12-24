import type { OutlineDrawing } from "@ovr/contracts/overlay/drawing";

import { MARK_STROKE_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import { renderLabelAbove } from "@ovr/drawing/overlay/kinds/label";
import { drawPolyline } from "@ovr/drawing/overlay/kinds/path";
import { selectDrawingColor } from "@ovr/drawing/overlay/paint";
import { projectPoint } from "@ovr/drawing/overlay/project";
import { smoothContour } from "@ovr/drawing/overlay/smooth";
import type { DrawingRenderContext } from "@ovr/drawing/overlay/schema";

export function renderOutline(drawing: OutlineDrawing, context: DrawingRenderContext): void {
  const color = selectDrawingColor(drawing, context.palette);
  const points = smoothContour(
    drawing.points.map((point) => projectPoint(point, context.projection)),
  );

  drawPolyline({
    surface: context.surface,
    context,
    points,
    isClosed: true,
    isSmooth: true,
    color,
    strokeWidthInPixels: MARK_STROKE_IN_PIXELS,
  });

  const [top] = points.toSorted((first, second) => first.y - second.y);

  if (drawing.text !== undefined && top !== undefined) {
    renderLabelAbove(top, drawing.text, color, context);
  }
}
