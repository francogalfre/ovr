import { MARK_STROKE_IN_PIXELS } from "@/overlay/limits";
import { renderLabelAbove } from "@/overlay/kinds/label";
import { drawPolyline } from "@/overlay/kinds/path";
import { selectDrawingColor } from "@/overlay/paint";
import { projectPoint } from "@/overlay/project";
import { smoothContour } from "@/overlay/smooth";
import type { OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingRenderContext } from "@/overlay/schema";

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
