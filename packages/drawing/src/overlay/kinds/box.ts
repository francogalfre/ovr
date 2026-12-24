import type { BoxDrawing } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { findVisiblePart, keepInside } from "@ovr/drawing/overlay/visible";
import {
  CORNER_ARM_MAXIMUM_IN_PIXELS,
  CORNER_ARM_MINIMUM_IN_PIXELS,
  CORNER_ARM_RATIO,
  CORNER_GAP_IN_PIXELS,
  CORNER_LABEL_OFFSET_IN_PIXELS,
  CORNER_RADIUS_IN_PIXELS,
  CORNER_SCREEN_MARGIN_IN_PIXELS,
  CORNER_STROKE_IN_PIXELS,
} from "@ovr/drawing/overlay/limits";
import { renderLabelText } from "@ovr/drawing/overlay/kinds/label";
import { selectDrawingColor, strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import { projectBox } from "@ovr/drawing/overlay/project";
import { turnPoint } from "@ovr/drawing/overlay/turn";
import type {
  CornerPin,
  CornerStyle,
  DrawingRenderContext,
  PixelBox,
} from "@ovr/drawing/overlay/schema";

const QUARTER_TURN_IN_RADIANS = Math.PI / 2;

function hugBox(box: PixelBox): PixelBox {
  return {
    x: box.x - CORNER_GAP_IN_PIXELS,
    y: box.y - CORNER_GAP_IN_PIXELS,
    width: box.width + 2 * CORNER_GAP_IN_PIXELS,
    height: box.height + 2 * CORNER_GAP_IN_PIXELS,
  };
}

function buildCornerPins({ x, y, width, height }: PixelBox): CornerPin[] {
  return [
    { x, y, horizontalDirection: 1, verticalDirection: 1 },
    { x: x + width, y, horizontalDirection: -1, verticalDirection: 1 },
    { x: x + width, y: y + height, horizontalDirection: -1, verticalDirection: -1 },
    { x, y: y + height, horizontalDirection: 1, verticalDirection: -1 },
  ];
}

function styleCorners(box: PixelBox): CornerStyle {
  const shorterSide = Math.min(box.width, box.height);
  const armLength = Math.min(
    Math.max(shorterSide * CORNER_ARM_RATIO, CORNER_ARM_MINIMUM_IN_PIXELS),
    CORNER_ARM_MAXIMUM_IN_PIXELS,
    shorterSide / 2,
  );

  return { armLength, radius: Math.min(CORNER_RADIUS_IN_PIXELS, armLength) };
}

function drawCorner(
  corner: CornerPin,
  { armLength, radius }: CornerStyle,
  place: (point: PixelPoint) => PixelPoint,
  color: string,
  context: DrawingRenderContext,
): void {
  const { surface } = context;
  const along = (distance: number): PixelPoint =>
    place({ x: corner.x + corner.horizontalDirection * distance, y: corner.y });
  const down = (distance: number): PixelPoint =>
    place({ x: corner.x, y: corner.y + corner.verticalDirection * distance });
  const [start, bend, pin, rise, end] = [
    along(armLength),
    along(radius),
    place(corner),
    down(radius),
    down(armLength),
  ];

  surface.beginPath();
  surface.moveTo(start.x, start.y);
  surface.lineTo(bend.x, bend.y);
  surface.quadraticCurveTo(pin.x, pin.y, rise.x, rise.y);
  surface.lineTo(end.x, end.y);
  strokePathWithOutline({
    surface,
    palette: context.palette,
    color,
    strokeWidthInPixels: CORNER_STROKE_IN_PIXELS,
    pathLengthInPixels: 2 * (armLength - radius) + radius * QUARTER_TURN_IN_RADIANS,
    progress: context.progress,
  });
}

export function renderBox(drawing: BoxDrawing, context: DrawingRenderContext): void {
  if (drawing.isAnchorOnly === true) {
    return;
  }

  const box = hugBox(projectBox(drawing.box, context.projection));
  const turn = (drawing.turn ?? 0) * (context.projection.isMirrored ? -1 : 1);
  const view = findVisiblePart(box, turn, context.projection.canvasSize);

  if (view === null) {
    return;
  }

  const color = selectDrawingColor(drawing, context.palette);
  const center = { x: view.x + view.width / 2, y: view.y + view.height / 2 };
  const style = styleCorners(view);
  const place = (point: PixelPoint): PixelPoint => turnPoint(point, center, turn);
  const corners = buildCornerPins(view).map((corner) =>
    keepInside(corner, style, place, context.projection.canvasSize),
  );

  for (const { corner, placed } of corners) {
    drawCorner(corner, style, placed, color, context);
  }

  if (drawing.text) {
    const top = Math.min(...corners.map(({ corner, placed }) => placed(corner).y));
    const above = {
      x: center.x,
      y: Math.max(top - CORNER_LABEL_OFFSET_IN_PIXELS, CORNER_SCREEN_MARGIN_IN_PIXELS),
    };

    renderLabelText(above, drawing.text, color, context);
  }
}
