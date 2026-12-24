import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import { CANVAS_MARGIN_IN_PIXELS } from "@ovr/drawing/overlay/limits";

function keepWithin(center: number, length: number, limit: number): number {
  const half = length / 2 + CANVAS_MARGIN_IN_PIXELS;

  return Math.max(half, Math.min(center, limit - half));
}

export function keepInsideCanvas(
  center: PixelPoint,
  size: PixelSize,
  canvasSize: PixelSize,
): PixelPoint {
  return {
    x: keepWithin(center.x, size.width, canvasSize.width),
    y: keepWithin(center.y, size.height, canvasSize.height),
  };
}
