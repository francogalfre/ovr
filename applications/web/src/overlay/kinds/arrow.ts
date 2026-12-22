import {
  ARROW_CURVE_MAXIMUM_OFFSET_IN_PIXELS,
  ARROW_CURVE_MINIMUM_OFFSET_IN_PIXELS,
  ARROW_CURVE_OFFSET_RATIO,
  ARROW_HEAD_ANGLE_IN_RADIANS,
  ARROW_HEAD_LENGTH_IN_PIXELS,
  ARROW_HEAD_PROGRESS_START,
  MARK_STROKE_IN_PIXELS,
} from "@/overlay/limits";
import { selectDrawingColor, strokePathWithOutline } from "@/overlay/paint";
import { projectPoint } from "@/overlay/project";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import type { ArrowDrawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingRenderContext } from "@/overlay/schema";

function computeArrowControlPoint(from: PixelPoint, to: PixelPoint): PixelPoint {
  const deltaX = to.x - from.x;
  const deltaY = to.y - from.y;
  const distance = Math.hypot(deltaX, deltaY);
  const curveOffset = Math.min(
    Math.max(distance * ARROW_CURVE_OFFSET_RATIO, ARROW_CURVE_MINIMUM_OFFSET_IN_PIXELS),
    ARROW_CURVE_MAXIMUM_OFFSET_IN_PIXELS,
  );

  return {
    x: (from.x + to.x) / 2 - (deltaY / distance) * curveOffset,
    y: (from.y + to.y) / 2 + (deltaX / distance) * curveOffset,
  };
}

function computeArrowHeadPoints(to: PixelPoint, control: PixelPoint): PixelPoint[] {
  const angle = Math.atan2(to.y - control.y, to.x - control.x);
  const leftAngle = angle - ARROW_HEAD_ANGLE_IN_RADIANS;
  const rightAngle = angle + ARROW_HEAD_ANGLE_IN_RADIANS;

  return [
    {
      x: to.x - ARROW_HEAD_LENGTH_IN_PIXELS * Math.cos(leftAngle),
      y: to.y - ARROW_HEAD_LENGTH_IN_PIXELS * Math.sin(leftAngle),
    },
    to,
    {
      x: to.x - ARROW_HEAD_LENGTH_IN_PIXELS * Math.cos(rightAngle),
      y: to.y - ARROW_HEAD_LENGTH_IN_PIXELS * Math.sin(rightAngle),
    },
  ];
}

function computeHeadProgress(progress: number): number {
  const remainingProgress =
    (progress - ARROW_HEAD_PROGRESS_START) / (1 - ARROW_HEAD_PROGRESS_START);

  return Math.min(Math.max(remainingProgress, 0), 1);
}

export function renderArrow(drawing: ArrowDrawing, context: DrawingRenderContext): void {
  const from = projectPoint(drawing.from, context.projection);
  const to = projectPoint(drawing.to, context.projection);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);

  if (distance === 0) {
    return;
  }

  const control = computeArrowControlPoint(from, to);
  const [leftHead, tip, rightHead] = computeArrowHeadPoints(to, control);
  const color = selectDrawingColor(drawing, context.palette);

  if (leftHead === undefined || tip === undefined || rightHead === undefined) {
    return;
  }

  context.surface.beginPath();
  context.surface.moveTo(from.x, from.y);
  context.surface.quadraticCurveTo(control.x, control.y, to.x, to.y);
  strokePathWithOutline({
    surface: context.surface,
    palette: context.palette,
    color,
    strokeWidthInPixels: MARK_STROKE_IN_PIXELS,
    pathLengthInPixels:
      Math.hypot(control.x - from.x, control.y - from.y) +
      Math.hypot(to.x - control.x, to.y - control.y),
    progress: context.progress,
  });

  context.surface.beginPath();
  context.surface.moveTo(leftHead.x, leftHead.y);
  context.surface.lineTo(tip.x, tip.y);
  context.surface.lineTo(rightHead.x, rightHead.y);
  strokePathWithOutline({
    surface: context.surface,
    palette: context.palette,
    color,
    strokeWidthInPixels: MARK_STROKE_IN_PIXELS,
    pathLengthInPixels: 2 * ARROW_HEAD_LENGTH_IN_PIXELS,
    progress: computeHeadProgress(context.progress),
  });
}
