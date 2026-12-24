import { cutCurve, pointOnCurve } from "@/overlay/bend";
import { drawHead, measureHeadLength } from "@/overlay/kinds/head";
import { MARK_STROKE_IN_PIXELS } from "@/overlay/limits";
import { selectDrawingColor, strokePathWithOutline } from "@/overlay/paint";
import { findHeadShare, measureArrowLength, planArrow } from "@/overlay/course";
import type { ArrowDrawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingRenderContext } from "@/overlay/schema";

export function renderArrow(drawing: ArrowDrawing, context: DrawingRenderContext): void {
  const course = planArrow(drawing, context);

  if (course === null) {
    return;
  }

  const { surface, palette, progress } = context;
  const color = selectDrawingColor(drawing, palette);
  const lengthInPixels = measureArrowLength(course);
  const headShare = findHeadShare(course, measureHeadLength(lengthInPixels));
  const line = cutCurve(course.curve, headShare);

  surface.beginPath();
  surface.moveTo(line.from.x, line.from.y);
  surface.quadraticCurveTo(line.control.x, line.control.y, line.to.x, line.to.y);
  strokePathWithOutline({
    surface,
    palette,
    color,
    strokeWidthInPixels: MARK_STROKE_IN_PIXELS,
    pathLengthInPixels: lengthInPixels,
    progress,
  });

  const head = { tip: pointOnCurve(course.curve, course.share), base: line.to };

  drawHead({ surface, palette, color, head, progress });
}
