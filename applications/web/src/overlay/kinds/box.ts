import {
  BOX_BRACKET_LENGTH_IN_PIXELS,
  BOX_CORNER_RADIUS_IN_PIXELS,
  MARK_STROKE_IN_PIXELS,
} from "@/overlay/limits";
import { renderLabelAbove } from "@/overlay/kinds/label";
import { selectDrawingColor, strokePathWithOutline } from "@/overlay/paint";
import { projectBox } from "@/overlay/project";
import type { BoxDrawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingRenderContext, PixelBox } from "@/overlay/schema";

type CornerPin = {
  x: number;
  y: number;
  horizontalDirection: number;
  verticalDirection: number;
};

const QUARTER_TURN_IN_RADIANS = Math.PI / 2;

function buildCornerPins(box: PixelBox): CornerPin[] {
  return [
    { x: box.x, y: box.y, horizontalDirection: 1, verticalDirection: 1 },
    { x: box.x + box.width, y: box.y, horizontalDirection: -1, verticalDirection: 1 },
    {
      x: box.x + box.width,
      y: box.y + box.height,
      horizontalDirection: -1,
      verticalDirection: -1,
    },
    { x: box.x, y: box.y + box.height, horizontalDirection: 1, verticalDirection: -1 },
  ];
}

function drawCorner(
  corner: CornerPin,
  armLength: number,
  cornerRadius: number,
  color: string,
  context: DrawingRenderContext,
): void {
  const surface = context.surface;
  const straightLength = Math.max(armLength - cornerRadius, 0);

  surface.beginPath();
  surface.moveTo(corner.x + corner.horizontalDirection * armLength, corner.y);
  surface.lineTo(corner.x + corner.horizontalDirection * cornerRadius, corner.y);
  surface.quadraticCurveTo(
    corner.x,
    corner.y,
    corner.x,
    corner.y + corner.verticalDirection * cornerRadius,
  );
  surface.lineTo(corner.x, corner.y + corner.verticalDirection * armLength);
  strokePathWithOutline({
    surface,
    palette: context.palette,
    color,
    strokeWidthInPixels: MARK_STROKE_IN_PIXELS,
    pathLengthInPixels: 2 * straightLength + cornerRadius * QUARTER_TURN_IN_RADIANS,
    progress: context.progress,
  });
}

export function renderBox(drawing: BoxDrawing, context: DrawingRenderContext): void {
  const box = projectBox(drawing.box, context.projection);
  const color = selectDrawingColor(drawing, context.palette);
  const armLength = Math.min(
    BOX_BRACKET_LENGTH_IN_PIXELS,
    Math.abs(box.width) / 2,
    Math.abs(box.height) / 2,
  );
  const cornerRadius = Math.min(
    BOX_CORNER_RADIUS_IN_PIXELS,
    armLength,
    Math.abs(box.width) / 4,
    Math.abs(box.height) / 4,
  );

  for (const corner of buildCornerPins(box)) {
    drawCorner(corner, armLength, cornerRadius, color, context);
  }

  if (drawing.text !== undefined) {
    renderLabelAbove({ x: box.x + box.width / 2, y: box.y }, drawing.text, color, context);
  }
}
