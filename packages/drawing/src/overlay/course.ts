import type { ArrowDrawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { chooseAim, placeArrow } from "@ovr/drawing/overlay/aim";
import { findEntryShare, findShareBefore, pointOnCurve } from "@ovr/drawing/overlay/bend";
import {
  ARROW_CURVE_MAXIMUM_OFFSET_IN_PIXELS,
  ARROW_CURVE_MINIMUM_OFFSET_IN_PIXELS,
  ARROW_CURVE_OFFSET_RATIO,
  ARROW_HEAD_LENGTH_IN_PIXELS,
  ARROW_TIP_GAP_IN_PIXELS,
} from "@ovr/drawing/overlay/limits";
import { projectBox, projectPoint } from "@ovr/drawing/overlay/project";
import type {
  ArrowCourse,
  DrawingRenderContext,
  PixelBox,
  QuadraticCurve,
} from "@ovr/drawing/overlay/schema";

function computeControlPoint(from: PixelPoint, to: PixelPoint): PixelPoint {
  const deltaX = to.x - from.x;
  const deltaY = to.y - from.y;
  const distance = Math.hypot(deltaX, deltaY);
  const offset = Math.min(
    Math.max(distance * ARROW_CURVE_OFFSET_RATIO, ARROW_CURVE_MINIMUM_OFFSET_IN_PIXELS),
    ARROW_CURVE_MAXIMUM_OFFSET_IN_PIXELS,
  );

  return {
    x: (from.x + to.x) / 2 - (deltaY / distance) * offset,
    y: (from.y + to.y) / 2 + (deltaX / distance) * offset,
  };
}

function readTipBox(drawing: ArrowDrawing, context: DrawingRenderContext): PixelBox {
  if (drawing.tipBox !== undefined) {
    return projectBox(drawing.tipBox, context.projection);
  }

  return { ...projectPoint(drawing.to, context.projection), width: 0, height: 0 };
}

function planLink(drawing: ArrowDrawing, context: DrawingRenderContext): ArrowCourse | null {
  if (drawing.from === undefined) {
    return null;
  }

  const from = projectPoint(drawing.from, context.projection);
  const to = projectPoint(drawing.to, context.projection);

  if (from.x === to.x && from.y === to.y) {
    return null;
  }

  const curve = { from, control: computeControlPoint(from, to), to };
  const box = readTipBox(drawing, context);
  const share =
    drawing.tipBox === undefined
      ? 1
      : findEntryShare(curve, {
          x: box.x - ARROW_TIP_GAP_IN_PIXELS,
          y: box.y - ARROW_TIP_GAP_IN_PIXELS,
          width: box.width + 2 * ARROW_TIP_GAP_IN_PIXELS,
          height: box.height + 2 * ARROW_TIP_GAP_IN_PIXELS,
        });
  const tip = pointOnCurve(curve, share);
  const isTooShort = Math.hypot(tip.x - from.x, tip.y - from.y) < ARROW_HEAD_LENGTH_IN_PIXELS;

  return isTooShort ? null : { curve, share };
}

function straighten(from: PixelPoint, to: PixelPoint): QuadraticCurve {
  return { from, control: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, to };
}

function planPointer(drawing: ArrowDrawing, context: DrawingRenderContext): ArrowCourse | null {
  const request = {
    canvasSize: context.projection.canvasSize,
    avoided: context.pointing?.findLabel(drawing, context) ?? null,
    previous: context.pointing?.aimsById.get(drawing.id),
  };
  const fullBox = readTipBox(drawing, context);
  const point = { ...projectPoint(drawing.to, context.projection), width: 0, height: 0 };
  const fullAim = chooseAim({ ...request, box: fullBox });
  const box = fullAim === null ? point : fullBox;
  const aim = fullAim ?? chooseAim({ ...request, box });

  if (aim === null) {
    return null;
  }

  context.pointing?.aimsById.set(drawing.id, aim);

  const { from, tip } = placeArrow(box, aim);

  return { curve: straighten(from, tip), share: 1 };
}

export function planArrow(
  drawing: ArrowDrawing,
  context: DrawingRenderContext,
): ArrowCourse | null {
  return planLink(drawing, context) ?? planPointer(drawing, context);
}

export function measureArrowLength({ curve, share }: ArrowCourse): number {
  const tip = pointOnCurve(curve, share);
  const middle = pointOnCurve(curve, share / 2);

  return (
    Math.hypot(middle.x - curve.from.x, middle.y - curve.from.y) +
    Math.hypot(tip.x - middle.x, tip.y - middle.y)
  );
}

export function findHeadShare({ curve, share }: ArrowCourse, headLength: number): number {
  return findShareBefore(curve, share, headLength);
}
