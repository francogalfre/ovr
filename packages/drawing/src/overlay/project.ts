import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";
import type {
  NormalizedBox,
  NormalizedPoint,
  PixelPoint,
  PixelSize,
} from "@ovr/contracts/overlay/schema";

import type { ProjectionMetrics } from "@ovr/drawing/overlay/contract";
import type { PixelBox, ProjectionRequest } from "@ovr/drawing/overlay/schema";

export function selectFrameSize(videoSize: PixelSize, displaySize: PixelSize): PixelSize {
  if (videoSize.width === 0 || videoSize.height === 0) {
    return displaySize;
  }

  return videoSize;
}

export function computeProjectionMetrics(request: ProjectionRequest): ProjectionMetrics {
  const scale = Math.max(
    request.canvasSize.width / request.videoSize.width,
    request.canvasSize.height / request.videoSize.height,
  );
  const renderedWidth = request.videoSize.width * scale;
  const renderedHeight = request.videoSize.height * scale;

  return {
    scale,
    offsetX: (request.canvasSize.width - renderedWidth) / 2,
    offsetY: (request.canvasSize.height - renderedHeight) / 2,
  };
}

export function projectPoint(
  normalizedPoint: NormalizedPoint,
  request: ProjectionRequest,
): PixelPoint {
  const metrics = computeProjectionMetrics(request);
  const projectedX =
    metrics.offsetX +
    (normalizedPoint.x / NORMALIZED_COORDINATE_MAXIMUM) * request.videoSize.width * metrics.scale;
  const projectedY =
    metrics.offsetY +
    (normalizedPoint.y / NORMALIZED_COORDINATE_MAXIMUM) * request.videoSize.height * metrics.scale;

  return {
    x: request.isMirrored ? request.canvasSize.width - projectedX : projectedX,
    y: projectedY,
  };
}

export function projectBox(normalizedBox: NormalizedBox, request: ProjectionRequest): PixelBox {
  const firstCorner = projectPoint({ x: normalizedBox.x, y: normalizedBox.y }, request);
  const secondCorner = projectPoint(
    { x: normalizedBox.x + normalizedBox.width, y: normalizedBox.y + normalizedBox.height },
    request,
  );
  const left = Math.min(firstCorner.x, secondCorner.x);
  const top = Math.min(firstCorner.y, secondCorner.y);

  return {
    x: left,
    y: top,
    width: Math.max(firstCorner.x, secondCorner.x) - left,
    height: Math.max(firstCorner.y, secondCorner.y) - top,
  };
}

export function projectRadius(radius: number, request: ProjectionRequest): number {
  const metrics = computeProjectionMetrics(request);
  const shorterSideInPixels = Math.min(request.videoSize.width, request.videoSize.height);

  return (radius / NORMALIZED_COORDINATE_MAXIMUM) * shorterSideInPixels * metrics.scale;
}

export function unprojectPoint(pixel: PixelPoint, request: ProjectionRequest): NormalizedPoint {
  const metrics = computeProjectionMetrics(request);
  const unmirroredX = request.isMirrored ? request.canvasSize.width - pixel.x : pixel.x;
  const videoPoint = {
    x: (unmirroredX - metrics.offsetX) / metrics.scale,
    y: (pixel.y - metrics.offsetY) / metrics.scale,
  };

  return normalizedPointFromVideoPoint(videoPoint, request.videoSize);
}

export function unprojectRadius(radiusInPixels: number, request: ProjectionRequest): number {
  return radiusInPixels / projectRadius(1, request);
}

export function videoPointFromNormalizedPoint(
  normalizedPoint: NormalizedPoint,
  videoSize: PixelSize,
): PixelPoint {
  return {
    x: (normalizedPoint.x / NORMALIZED_COORDINATE_MAXIMUM) * videoSize.width,
    y: (normalizedPoint.y / NORMALIZED_COORDINATE_MAXIMUM) * videoSize.height,
  };
}

export function normalizedPointFromVideoPoint(
  videoPoint: PixelPoint,
  videoSize: PixelSize,
): NormalizedPoint {
  return {
    x: (videoPoint.x / videoSize.width) * NORMALIZED_COORDINATE_MAXIMUM,
    y: (videoPoint.y / videoSize.height) * NORMALIZED_COORDINATE_MAXIMUM,
  };
}
