import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";
import { computeProjectionMetrics } from "@ovr/drawing/overlay/project";
import type { CanvasPoint, ImagePointRequest } from "@ovr/drawing/room/geometry";

export function toCanvasPoint({ point, videoSize, canvasSize }: ImagePointRequest): CanvasPoint {
  const metrics = computeProjectionMetrics({ canvasSize, videoSize, isMirrored: false });
  const horizontal = (point.x / NORMALIZED_COORDINATE_MAXIMUM) * videoSize.width * metrics.scale;
  const vertical = (point.y / NORMALIZED_COORDINATE_MAXIMUM) * videoSize.height * metrics.scale;

  return {
    horizontal: (metrics.offsetX + horizontal) / canvasSize.width,
    vertical: (metrics.offsetY + vertical) / canvasSize.height,
  };
}
