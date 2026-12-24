import type { ArrowDrawing } from "@ovr/contracts/overlay/drawing";

import { cutCurve, pointOnCurve } from "@ovr/drawing/overlay/bend";
import { drawHead, measureHeadLength } from "@ovr/drawing/overlay/kinds/head";
import { MARK_STROKE_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import { selectDrawingColor, strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import { findHeadShare, measureArrowLength, planArrow } from "@ovr/drawing/overlay/course";
import type { DrawingRenderContext } from "@ovr/drawing/overlay/schema";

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
