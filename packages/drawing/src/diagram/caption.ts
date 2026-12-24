import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { doBoxesOverlap, interpolate, isBoxInside } from "@ovr/drawing/diagram/border";
import { CAPTION_GAP_IN_PIXELS } from "@ovr/drawing/diagram/limits";
import { sampleCurve } from "@ovr/drawing/diagram/route";
import type { Caption, CaptionRequest, Curve } from "@ovr/drawing/diagram/schema";
import type { PixelBox } from "@ovr/drawing/overlay/schema";

const RATIOS = [0.5, 0.4, 0.6, 0.3, 0.7] as const;

const SIDES = [1, -1, 2, -2] as const;

function findNormal(curve: Curve, ratio: number): PixelPoint {
  const tangent = {
    x:
      interpolate(curve.control, curve.end, ratio).x -
      interpolate(curve.start, curve.control, ratio).x,
    y:
      interpolate(curve.control, curve.end, ratio).y -
      interpolate(curve.start, curve.control, ratio).y,
  };
  const length = Math.max(Math.hypot(tangent.x, tangent.y), 1);
  const normal = { x: tangent.y / length, y: -tangent.x / length };
  const isBelow = normal.y > 0 || (normal.y === 0 && normal.x < 0);

  return isBelow ? { x: -normal.x, y: -normal.y } : normal;
}

function placeBeside(request: CaptionRequest, ratio: number, side: number): PixelBox {
  const { width, height } = request.size;
  const point = sampleCurve(request.curve, ratio);
  const normal = findNormal(request.curve, ratio);
  const reach =
    (Math.abs(normal.x) * width + Math.abs(normal.y) * height) / 2 + CAPTION_GAP_IN_PIXELS;
  const offset = reach * side;

  return {
    x: point.x + normal.x * offset - width / 2,
    y: point.y + normal.y * offset - height / 2,
    width,
    height,
  };
}

export function placeCaption(request: CaptionRequest): Caption | null {
  const boxes = SIDES.flatMap((side) => RATIOS.map((ratio) => placeBeside(request, ratio, side)));
  const free = boxes.find(
    (box) =>
      isBoxInside(box, request.area) &&
      request.blocked.every((other) => !doBoxesOverlap(box, other)),
  );

  return free === undefined ? null : { text: request.text, box: free };
}
